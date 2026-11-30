"""Gateway pembayaran tiruan (offline) yang berperilaku seperti DOKU Checkout + Hold & Release.

[CERMIN] Alur di produksi: createCheckout -> pembeli bayar -> DOKU mengirim notifikasi
bertanda tangan -> backend memverifikasi -> dana ditahan (hold_settlement) -> releaseSettlement.

Di sini tidak ada jaringan dan tidak ada kunci API asli; kunci uji dibuat lokal.
"""

from __future__ import annotations

import json
import uuid
from dataclasses import dataclass, field

from .signature import build_signature, verify_signature

NOTIFICATION_TARGET = "/functions/v1/doku-notification"


@dataclass
class MockDokuGateway:
    client_id: str = "BRN-OFFLINE-DEMO"
    secret_key: str = "SK-offline-demo-bukan-rahasia"
    checkouts: dict[str, int] = field(default_factory=dict)
    released: list[str] = field(default_factory=list)
    refunded: list[str] = field(default_factory=list)
    _counter: int = 0

    def create_checkout(self, invoice_number: str, amount: int) -> dict:
        self.checkouts[invoice_number] = amount
        return {
            "invoice_number": invoice_number,
            "amount": amount,
            "payment_url": f"offline://checkout/{invoice_number}",
            "hold_settlement": True,
        }

    def _request_id(self) -> str:
        self._counter += 1
        return str(uuid.UUID(int=self._counter))  # deterministik untuk keterulangan

    def notification(
        self,
        invoice_number: str,
        *,
        status: str = "SUCCESS",
        amount: int | None = None,
        channel: str = "VIRTUAL_ACCOUNT_BCA",
        timestamp: str = "2026-11-30T03:00:00Z",
        request_id: str | None = None,
    ) -> tuple[dict[str, str], str]:
        """Bangun notifikasi persis seperti yang DOKU kirim (header + body mentah)."""
        body = json.dumps(
            {
                "order": {"invoice_number": invoice_number, "amount": amount if amount is not None else self.checkouts[invoice_number]},
                "transaction": {"status": status, "original_request_id": f"orig-{invoice_number}"},
                "channel": {"id": channel},
            },
            separators=(",", ":"),
        )
        rid = request_id or self._request_id()
        headers = {
            "Client-Id": self.client_id,
            "Request-Id": rid,
            "Request-Timestamp": timestamp,
            "Signature": build_signature(
                secret_key=self.secret_key,
                client_id=self.client_id,
                request_id=rid,
                timestamp=timestamp,
                target=NOTIFICATION_TARGET,
                body=body,
            ),
        }
        return headers, body

    def verify(self, headers: dict[str, str], body: str) -> bool:
        return verify_signature(
            headers,
            body,
            secret_key=self.secret_key,
            expected_client_id=self.client_id,
            target=NOTIFICATION_TARGET,
        )

    def release_settlement(self, invoice_number: str) -> None:
        self.released.append(invoice_number)

    def refund(self, invoice_number: str) -> None:
        self.refunded.append(invoice_number)
