"""Alur uang dan status order pada mesin escrow."""

import pytest

from deartra_offline.escrow import EscrowError, Marketplace, OrderStatus, PaymentStatus


@pytest.fixture
def mk():
    m = Marketplace()
    m.register("nadia", "artist", "Nadia")
    m.register("raka", "client", "Raka")
    m.svc = m.create_service("nadia", "Ilustrasi", 150_000, delivery_days=5)
    return m


def _paid_order(mk, brief="Gambar OC aku style anime, background polos"):
    order, _ = mk.create_order("raka", mk.svc.id, brief)
    assert mk.handle_notification(*mk.gateway.notification(f"{order.code}-1")) == "paid"
    return order


def test_fee_10_persen_dan_bagian_artist(mk):
    order, checkout = mk.create_order("raka", mk.svc.id, "Gambar OC aku style anime")
    assert (order.fee, order.artist_amount) == (15_000, 135_000)
    assert checkout["hold_settlement"] is True


def test_validasi_harga_brief_dan_pesan_jasa_sendiri(mk):
    with pytest.raises(EscrowError):
        mk.create_service("nadia", "Murah banget", 5_000)
    with pytest.raises(EscrowError):
        mk.create_order("raka", mk.svc.id, "pendek")
    with pytest.raises(EscrowError):
        mk.create_order("nadia", mk.svc.id, "Pesan jasa sendiri harus ditolak")


def test_lunas_hanya_lewat_notifikasi_sah_dan_dana_ditahan(mk):
    order = _paid_order(mk)
    assert order.status == OrderStatus.IN_PROGRESS
    assert mk.artist_balance("nadia") == {"pending": 135_000, "available": 0}
    assert mk.payments["PAY0003"].status == PaymentStatus.PAID_HELD


def test_nominal_tidak_cocok_ditolak(mk):
    order, _ = mk.create_order("raka", mk.svc.id, "Gambar OC aku style anime")
    assert mk.handle_notification(*mk.gateway.notification(f"{order.code}-1", amount=1_000)) == "amount_mismatch"
    assert order.status == OrderStatus.AWAITING_PAYMENT


def test_replay_dan_notifikasi_ganda_tidak_mendobel_ledger(mk):
    order, _ = mk.create_order("raka", mk.svc.id, "Gambar OC aku style anime")
    h, b = mk.gateway.notification(f"{order.code}-1")
    assert mk.handle_notification(h, b) == "paid"
    assert mk.handle_notification(h, b) == "replay_ignored"
    assert mk.handle_notification(*mk.gateway.notification(f"{order.code}-1")) == "already_paid"
    assert len([e for e in mk.ledger if e.order_id == order.id]) == 1


def test_hanya_klien_yang_bisa_approve_dan_dana_cair(mk):
    order = _paid_order(mk)
    mk.deliver("nadia", order.id, "Selesai")
    with pytest.raises(EscrowError):
        mk.approve("nadia", order.id)
    mk.approve("raka", order.id)
    assert order.status == OrderStatus.COMPLETED
    assert mk.artist_balance("nadia")["available"] == 135_000
    assert mk.gateway.released == [f"{order.code}-1"]


def test_kirim_hasil_wajib_sudah_dibayar(mk):
    order, _ = mk.create_order("raka", mk.svc.id, "Gambar OC aku style anime")
    with pytest.raises(EscrowError):
        mk.deliver("nadia", order.id, "Belum dibayar tapi dikirim")


def test_auto_release_setelah_3_hari_bukan_sebelumnya(mk):
    order = _paid_order(mk)
    mk.deliver("nadia", order.id)
    mk.clock.advance(days=2, hours=23)
    assert mk.run_auto_release() == []
    mk.clock.advance(hours=1)
    assert mk.run_auto_release() == [order.id]
    assert order.status == OrderStatus.COMPLETED


def test_refund_hanya_setelah_tenggat_plus_masa_tenggang(mk):
    order = _paid_order(mk)
    mk.clock.advance(days=6)
    with pytest.raises(EscrowError):
        mk.request_refund("raka", order.id)
    mk.clock.advance(days=1)
    mk.request_refund("raka", order.id)
    assert order.status == OrderStatus.REFUNDED
    assert mk.artist_balance("nadia") == {"pending": 0, "available": 0}


def test_batal_hanya_sebelum_dibayar(mk):
    order = _paid_order(mk)
    with pytest.raises(EscrowError):
        mk.cancel("raka", order.id)
