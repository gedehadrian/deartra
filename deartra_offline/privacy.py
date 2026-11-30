"""[BARU-UAS] Penyamaran data pribadi untuk log audit (minimisasi data, UU No. 27/2022 PDP).

Log audit tetap berguna untuk investigasi sengketa, tetapi tidak menyimpan email,
nomor HP, NIK, atau nomor rekening secara utuh.
"""

from __future__ import annotations

import re

_EMAIL = re.compile(r"\b([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*@([A-Za-z0-9])[A-Za-z0-9.-]*\.([A-Za-z]{2,})\b")
_NIK = re.compile(r"\b(\d{4})\d{8}(\d{4})\b")  # 16 digit
_PHONE = re.compile(r"(?<!\d)(\+?62|0)(8\d)[\d\s.-]{6,12}(\d{2})(?!\d)")
_LONG_DIGITS = re.compile(r"(?<!\d)(\d{2})\d{4,10}(\d{2})(?!\d)")  # rekening 8-14 digit


def mask_pii(text: str) -> str:
    if not text:
        return text
    out = _EMAIL.sub(lambda m: f"{m.group(1)}***@{m.group(2)}***.{m.group(3)}", text)
    out = _NIK.sub(lambda m: f"{m.group(1)}********{m.group(2)}", out)
    out = _PHONE.sub(lambda m: f"{m.group(1)}{m.group(2)}******{m.group(3)}", out)
    out = _LONG_DIGITS.sub(lambda m: f"{m.group(1)}******{m.group(2)}", out)
    return out
