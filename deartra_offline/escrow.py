"""Mesin escrow marketplace komisi (offline).

[CERMIN] Logika status dan uang dari supabase/functions/api/index.ts dan _shared/core.ts:
  * fee platform 10%, harga Rp10.000 s.d. Rp100.000.000, brief minimal 10 karakter
  * order: awaiting_payment -> in_progress -> delivered -> (revision_requested) -> completed
  * pembayaran: pending -> paid_held -> released ; hanya notifikasi bertanda tangan sah yang
    bisa menandai lunas (bukti transfer/screenshot tidak pernah dipercaya)
  * markPaid idempoten; nominal yang tidak cocok ditolak

[BARU-UAS]
  * auto-release: klien diam 3 hari setelah hasil dikirim -> dana otomatis cair ke artist
  * refund otomatis: artist lewat tenggat + 2 hari tanpa kirim hasil -> klien bisa minta refund
  * anti replay: Request-Id notifikasi yang sama hanya diproses sekali
  * brief/catatan dipindai OffPlatformGuard; kontak luar disamarkan dan order ditandai
  * log audit disamarkan (privacy.mask_pii)
"""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from enum import Enum

from .gateway import MockDokuGateway
from .guard import OffPlatformGuard
from .privacy import mask_pii

PLATFORM_FEE_PERCENT = 10
MIN_PRICE, MAX_PRICE = 10_000, 100_000_000
AUTO_RELEASE_DAYS = 3  # [BARU-UAS]
REFUND_GRACE_DAYS = 2  # [BARU-UAS]


class OrderStatus(str, Enum):
    AWAITING_PAYMENT = "awaiting_payment"
    IN_PROGRESS = "in_progress"
    DELIVERED = "delivered"
    REVISION_REQUESTED = "revision_requested"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    REFUNDED = "refunded"


class PaymentStatus(str, Enum):
    PENDING = "pending"
    PAID_HELD = "paid_held"
    RELEASED = "released"
    FAILED = "failed"
    EXPIRED = "expired"
    REFUNDED = "refunded"


class EscrowError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status


@dataclass
class Clock:
    now: datetime = field(default_factory=lambda: datetime(2026, 11, 30, 9, 0, 0))

    def advance(self, **kwargs) -> None:
        self.now += timedelta(**kwargs)


@dataclass
class User:
    id: str
    role: str  # client | artist | admin
    name: str


@dataclass
class Service:
    id: str
    artist_id: str
    title: str
    price: int
    delivery_days: int
    active: bool = True


@dataclass
class Order:
    id: str
    code: str
    client_id: str
    artist_id: str
    service_id: str
    price: int
    fee: int
    artist_amount: int
    brief: str
    delivery_days: int
    status: OrderStatus = OrderStatus.AWAITING_PAYMENT
    created_at: datetime | None = None
    due_at: datetime | None = None
    delivered_at: datetime | None = None
    preview_watermarked: bool = False
    revisions: int = 0
    flags: list[str] = field(default_factory=list)


@dataclass
class Payment:
    id: str
    order_id: str
    invoice_number: str
    amount: int
    status: PaymentStatus = PaymentStatus.PENDING
    paid_at: datetime | None = None
    channel: str | None = None


@dataclass
class LedgerEntry:
    artist_id: str
    order_id: str
    type: str
    amount: int
    status: str  # pending | available | reversed


class Marketplace:
    def __init__(self, gateway: MockDokuGateway | None = None, clock: Clock | None = None):
        self.gateway = gateway or MockDokuGateway()
        self.clock = clock or Clock()
        self.guard = OffPlatformGuard()
        self.users: dict[str, User] = {}
        self.services: dict[str, Service] = {}
        self.orders: dict[str, Order] = {}
        self.payments: dict[str, Payment] = {}
        self.ledger: list[LedgerEntry] = []
        self.audit: list[dict] = []
        self._seen_request_ids: set[str] = set()
        self._seq = 0

    # ------------------------------------------------------------ util
    def _id(self, prefix: str) -> str:
        self._seq += 1
        return f"{prefix}{self._seq:04d}"

    def _log(self, kind: str, order_id: str | None = None, actor: str | None = None, note: str = "") -> None:
        self.audit.append(
            {"at": self.clock.now.isoformat(), "type": kind, "order_id": order_id, "actor": actor, "note": mask_pii(note)}
        )

    def _require(self, user_id: str, role: str | None = None) -> User:
        user = self.users.get(user_id)
        if not user:
            raise EscrowError(401, "Silakan masuk dulu.")
        if role and user.role != role and user.role != "admin":
            raise EscrowError(403, "Peran tidak sesuai untuk aksi ini.")
        return user

    def _order(self, order_id: str) -> Order:
        order = self.orders.get(order_id)
        if not order:
            raise EscrowError(404, "Order tidak ditemukan.")
        return order

    def _payment_for(self, order_id: str) -> Payment:
        for p in self.payments.values():
            if p.order_id == order_id:
                return p
        raise EscrowError(404, "Pembayaran tidak ditemukan.")

    # ------------------------------------------------------------ akun & jasa
    def register(self, user_id: str, role: str, name: str) -> User:
        if role not in {"client", "artist", "admin"}:
            raise EscrowError(400, "Peran tidak dikenal.")
        user = User(user_id, role, name)
        self.users[user_id] = user
        self._log("register", actor=user_id, note=f"{role}")
        return user

    def create_service(self, artist_id: str, title: str, price: int, delivery_days: int = 7) -> Service:
        self._require(artist_id, "artist")
        if not MIN_PRICE <= price <= MAX_PRICE:
            raise EscrowError(400, f"Harga harus Rp{MIN_PRICE:,} s.d. Rp{MAX_PRICE:,}.")
        svc = Service(self._id("SVC"), artist_id, title, price, delivery_days)
        self.services[svc.id] = svc
        return svc

    # ------------------------------------------------------------ order & bayar
    def create_order(self, client_id: str, service_id: str, brief: str) -> tuple[Order, dict]:
        self._require(client_id)
        svc = self.services.get(service_id)
        if not svc or not svc.active:
            raise EscrowError(404, "Jasa tidak ditemukan atau sudah tidak aktif.")
        if svc.artist_id == client_id:
            raise EscrowError(400, "Kamu tidak bisa memesan jasamu sendiri.")
        brief = (brief or "").strip()
        if len(brief) < 10:
            raise EscrowError(400, "Brief minimal 10 karakter.")

        scan = self.guard.scan(brief)
        fee = round(svc.price * PLATFORM_FEE_PERCENT / 100)
        order = Order(
            id=self._id("ORD"),
            code=f"DA{self.clock.now:%y%m%d}{self._seq:04d}",
            client_id=client_id,
            artist_id=svc.artist_id,
            service_id=svc.id,
            price=svc.price,
            fee=fee,
            artist_amount=svc.price - fee,
            brief=scan.masked_text if scan.flagged else brief,
            delivery_days=svc.delivery_days,
            created_at=self.clock.now,
        )
        if scan.flagged:
            order.flags.append(f"brief_offplatform:{scan.risk}")
            self._log("guard_flag", order.id, client_id, f"skor={scan.score} temuan={[f.kind for f in scan.findings]}")
        self.orders[order.id] = order
        payment = Payment(self._id("PAY"), order.id, f"{order.code}-1", svc.price)
        self.payments[payment.id] = payment
        checkout = self.gateway.create_checkout(payment.invoice_number, payment.amount)
        self._log("order_created", order.id, client_id, f"harga={svc.price} fee={fee}")
        return order, checkout

    def handle_notification(self, headers: dict[str, str], body: str) -> str:
        """Endpoint notifikasi gateway. Mengembalikan hasil singkat untuk log/uji."""
        if not self.gateway.verify(headers, body):
            self._log("notification_rejected", note="tanda tangan tidak sah")
            return "invalid_signature"
        request_id = {k.lower(): v for k, v in headers.items()}.get("request-id", "")
        if request_id in self._seen_request_ids:
            return "replay_ignored"
        self._seen_request_ids.add(request_id)

        data = json.loads(body)
        invoice = data["order"]["invoice_number"]
        payment = next((p for p in self.payments.values() if p.invoice_number == invoice), None)
        if not payment:
            return "unknown_invoice"
        status = data["transaction"]["status"]
        if status == "SUCCESS":
            if int(data["order"]["amount"]) != payment.amount:
                self._log("amount_mismatch", payment.order_id, note=f"harap {payment.amount}, terima {data['order']['amount']}")
                return "amount_mismatch"
            return "paid" if self._mark_paid(payment, data.get("channel", {}).get("id")) else "already_paid"
        if status in {"FAILED", "EXPIRED"} and payment.status == PaymentStatus.PENDING:
            payment.status = PaymentStatus(status.lower())
            return status.lower()
        return "pending"

    def _mark_paid(self, payment: Payment, channel: str | None) -> bool:
        if payment.status not in {PaymentStatus.PENDING, PaymentStatus.EXPIRED, PaymentStatus.FAILED}:
            return False  # idempoten
        payment.status = PaymentStatus.PAID_HELD
        payment.paid_at = self.clock.now
        payment.channel = channel
        order = self.orders[payment.order_id]
        if order.status == OrderStatus.AWAITING_PAYMENT:
            order.status = OrderStatus.IN_PROGRESS
            order.due_at = self.clock.now + timedelta(days=order.delivery_days)
        if not any(e.order_id == order.id and e.type == "order_earning" for e in self.ledger):
            self.ledger.append(LedgerEntry(order.artist_id, order.id, "order_earning", order.artist_amount, "pending"))
        self._log("paid_held", order.id, note=f"via {channel}")
        return True

    # ------------------------------------------------------------ pengerjaan
    def deliver(self, artist_id: str, order_id: str, note: str = "", watermarked_preview: bool = True) -> Order:
        self._require(artist_id, "artist")
        order = self._order(order_id)
        if order.artist_id != artist_id and self.users[artist_id].role != "admin":
            raise EscrowError(403, "Bukan order kamu.")
        if order.status not in {OrderStatus.IN_PROGRESS, OrderStatus.REVISION_REQUESTED}:
            raise EscrowError(409, "Order belum dibayar atau sudah selesai.")
        scan = self.guard.scan(note) if note else None
        if scan and scan.flagged:
            order.flags.append(f"catatan_offplatform:{scan.risk}")
        order.status = OrderStatus.DELIVERED
        order.delivered_at = self.clock.now
        order.preview_watermarked = watermarked_preview
        self._log("delivered", order.id, artist_id, scan.masked_text if scan else note)
        return order

    def request_revision(self, client_id: str, order_id: str, note: str) -> Order:
        order = self._order(order_id)
        if order.client_id != client_id:
            raise EscrowError(403, "Bukan order kamu.")
        if order.status != OrderStatus.DELIVERED:
            raise EscrowError(409, "Revisi hanya untuk hasil yang sudah dikirim.")
        order.status = OrderStatus.REVISION_REQUESTED
        order.revisions += 1
        self._log("revision_requested", order.id, client_id, note)
        return order

    def approve(self, client_id: str, order_id: str, *, system: bool = False) -> Order:
        order = self._order(order_id)
        if not system and order.client_id != client_id:
            raise EscrowError(403, "Hanya klien pemesan yang bisa menyetujui.")
        if order.status != OrderStatus.DELIVERED:
            raise EscrowError(409, "Belum ada hasil yang bisa disetujui.")
        payment = self._payment_for(order.id)
        if payment.status != PaymentStatus.PAID_HELD:
            raise EscrowError(409, "Dana tidak dalam status ditahan.")
        self.gateway.release_settlement(payment.invoice_number)
        payment.status = PaymentStatus.RELEASED
        order.status = OrderStatus.COMPLETED
        for e in self.ledger:
            if e.order_id == order.id and e.type == "order_earning":
                e.status = "available"
        self._log("auto_released" if system else "approved_released", order.id, None if system else client_id)
        return order

    # ------------------------------------------------------------ [BARU-UAS] perlindungan otomatis
    def run_auto_release(self) -> list[str]:
        """Lindungi artist: klien diam > AUTO_RELEASE_DAYS setelah hasil dikirim -> dana cair."""
        released = []
        for order in self.orders.values():
            if (
                order.status == OrderStatus.DELIVERED
                and order.delivered_at
                and self.clock.now - order.delivered_at >= timedelta(days=AUTO_RELEASE_DAYS)
            ):
                self.approve(order.client_id, order.id, system=True)
                released.append(order.id)
        return released

    def request_refund(self, client_id: str, order_id: str) -> Order:
        """Lindungi klien: artist lewat tenggat + REFUND_GRACE_DAYS tanpa hasil -> uang kembali."""
        order = self._order(order_id)
        if order.client_id != client_id:
            raise EscrowError(403, "Bukan order kamu.")
        if order.status not in {OrderStatus.IN_PROGRESS, OrderStatus.REVISION_REQUESTED}:
            raise EscrowError(409, "Refund hanya untuk order yang belum selesai.")
        if not order.due_at or self.clock.now < order.due_at + timedelta(days=REFUND_GRACE_DAYS):
            raise EscrowError(409, "Belum melewati tenggat + masa tenggang.")
        payment = self._payment_for(order.id)
        self.gateway.refund(payment.invoice_number)
        payment.status = PaymentStatus.REFUNDED
        order.status = OrderStatus.REFUNDED
        for e in self.ledger:
            if e.order_id == order.id:
                e.status = "reversed"
        self._log("refunded", order.id, client_id, "artist melewati tenggat")
        return order

    def cancel(self, client_id: str, order_id: str) -> Order:
        order = self._order(order_id)
        if order.client_id != client_id:
            raise EscrowError(403, "Bukan order kamu.")
        if order.status != OrderStatus.AWAITING_PAYMENT:
            raise EscrowError(409, "Order yang sudah dibayar tidak bisa dibatalkan sepihak.")
        order.status = OrderStatus.CANCELLED
        self._log("cancelled", order.id, client_id)
        return order

    # ------------------------------------------------------------ laporan
    def artist_balance(self, artist_id: str) -> dict[str, int]:
        bal = {"pending": 0, "available": 0}
        for e in self.ledger:
            if e.artist_id == artist_id and e.status in bal:
                bal[e.status] += e.amount
        return bal

    def platform_revenue(self) -> int:
        return sum(o.fee for o in self.orders.values() if o.status == OrderStatus.COMPLETED)
