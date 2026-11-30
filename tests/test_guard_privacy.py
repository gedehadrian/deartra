"""Detektor ajakan off-platform dan penyamaran data pribadi."""

import pytest

from deartra_offline.guard import BaselineGuard, OffPlatformGuard
from deartra_offline.privacy import mask_pii

g = OffPlatformGuard()


@pytest.mark.parametrize(
    "text",
    [
        "Chat aku di WA aja ya 081234567890",
        "Nomor wa O8l2-3456-789O ya kak",
        "Ini nomerku nol delapan satu dua tiga empat lima enam tujuh delapan sembilan",
        "Lanjut lewat wa.me/6281234567890",
        "Kalau mau diskon pindah ke whatsapp aja +62 812-3456-7890",
    ],
)
def test_mendeteksi_nomor_hp_termasuk_yang_disamarkan(text):
    r = g.scan(text)
    assert r.flagged and r.risk == "tinggi"
    assert "[disembunyikan]" in r.masked_text


def test_nomor_rekening_butuh_konteks_bank():
    assert g.scan("Transfer ke BCA 1234567890 a.n. Rina").flagged
    assert not g.scan("Ukuran kanvas 1234567890 piksel, eh salah ketik").flagged


@pytest.mark.parametrize(
    "text",
    [
        "Harga Rp150.000 sudah termasuk 2x revisi ya kak",
        "Ukuran 3000x4000 px, kode order DA261124VHVF",
        "Wajah karakternya senyum, warna rambut biru",
        "Kak bisa transfer file PSD-nya juga?",
        "Reference pose dari @artistfavorit ya kak",
    ],
)
def test_pesan_komisi_biasa_tidak_ditandai(text):
    assert not g.scan(text).flagged


def test_baseline_salah_tangkap_kata_wajah():
    # Kelemahan baseline yang diperbaiki detektor baru: 'wa' ada di dalam 'wajah'.
    text = "Wajah karakternya senyum ya kak"
    assert BaselineGuard().is_flagged(text)
    assert not g.is_flagged(text)


def test_mask_pii_menyembunyikan_email_hp_nik_rekening():
    out = mask_pii("email rina.art@gmail.com, hp 081234567890, NIK 5204211609060001, rek 1234567890")
    for leak in ("rina.art@gmail.com", "081234567890", "5204211609060001", "1234567890"):
        assert leak not in out
    assert "r***@g***.com" in out
