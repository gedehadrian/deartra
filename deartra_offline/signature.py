"""Tanda tangan notifikasi gaya DOKU non-SNAP (HMAC-SHA256).

[CERMIN] supabase/functions/_shared/doku.ts -> buildSignature() dan verifyNotification().
Komponen yang ditandatangani:
    Client-Id:<id>\nRequest-Id:<id>\nRequest-Timestamp:<ts>\nRequest-Target:<path>[\nDigest:<base64(sha256(body))>]
"""

from __future__ import annotations

import base64
import hashlib
import hmac


def digest(body: str) -> str:
    return base64.b64encode(hashlib.sha256(body.encode("utf-8")).digest()).decode()


def build_signature(
    *,
    secret_key: str,
    client_id: str,
    request_id: str,
    timestamp: str,
    target: str,
    body: str | None = None,
) -> str:
    component = (
        f"Client-Id:{client_id}\n"
        f"Request-Id:{request_id}\n"
        f"Request-Timestamp:{timestamp}\n"
        f"Request-Target:{target}"
    )
    if body is not None:
        component += f"\nDigest:{digest(body)}"
    mac = hmac.new(secret_key.encode(), component.encode(), hashlib.sha256).digest()
    return "HMACSHA256=" + base64.b64encode(mac).decode()


def verify_signature(
    headers: dict[str, str],
    body: str,
    *,
    secret_key: str,
    expected_client_id: str,
    target: str,
) -> bool:
    """True hanya jika Client-Id cocok dan tanda tangan identik (perbandingan waktu-konstan)."""
    h = {k.lower(): v for k, v in headers.items()}
    signature = h.get("signature", "")
    client_id = h.get("client-id", "")
    if not signature or not secret_key or client_id != expected_client_id:
        return False
    expected = build_signature(
        secret_key=secret_key,
        client_id=client_id,
        request_id=h.get("request-id", ""),
        timestamp=h.get("request-timestamp", ""),
        target=target,
        body=body,
    )
    return hmac.compare_digest(expected, signature)
