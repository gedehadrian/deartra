"""Tanda tangan notifikasi harus identik dengan implementasi produksi (TypeScript/Node)."""

from deartra_offline.signature import build_signature, verify_signature

BASE = dict(secret_key="SK-test-secret", client_id="BRN-0000-TEST", request_id="req-1", timestamp="2026-11-20T10:00:00Z")
BODY = '{"order":{"invoice_number":"DA2611200001-1","amount":150000}}'


def test_signature_post_sama_dengan_referensi_node():
    # Nilai referensi dihitung dengan node:crypto (vektor yang sama dengan doku_test.ts).
    assert build_signature(**BASE, target="/checkout/v1/payment", body=BODY) == "HMACSHA256=SdgyUeEWyJoPlCga8XgjOx2qwkhZV0+DKtxlwpCIh24="


def test_signature_get_tanpa_digest_sama_dengan_referensi_node():
    assert build_signature(**BASE, target="/orders/v1/status/DA1") == "HMACSHA256=bIxyyGeiEWDTFGLSvyqIGNyLO7Uvvez+OvIKFn7dF1I="


def _headers(body):
    return {
        "Client-Id": BASE["client_id"], "Request-Id": BASE["request_id"], "Request-Timestamp": BASE["timestamp"],
        "Signature": build_signature(**BASE, target="/functions/v1/doku-notification", body=body),
    }


def test_verifikasi_menerima_yang_sah_dan_menolak_body_diubah():
    kw = dict(secret_key=BASE["secret_key"], expected_client_id=BASE["client_id"], target="/functions/v1/doku-notification")
    h = _headers(BODY)
    assert verify_signature(h, BODY, **kw)
    assert not verify_signature(h, BODY.replace("150000", "1"), **kw)


def test_verifikasi_menolak_client_id_asing_dan_secret_kosong():
    h = _headers(BODY)
    assert not verify_signature(h, BODY, secret_key=BASE["secret_key"], expected_client_id="BRN-LAIN", target="/functions/v1/doku-notification")
    assert not verify_signature(h, BODY, secret_key="", expected_client_id=BASE["client_id"], target="/functions/v1/doku-notification")
