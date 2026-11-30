"""[BARU-UAS] Deteksi ajakan transaksi di luar platform (off-platform) pada brief & catatan order.

Pola penipuan komisi di Instagram DM hampir selalu diawali dengan memindahkan
transaksi keluar dari sistem yang terlindungi: berbagi nomor WhatsApp, nomor
rekening, tautan, atau ajakan "transfer langsung biar nggak kena fee".

Dua detektor disediakan supaya hasil SEBELUM vs SESUDAH bisa diukur:
  * BaselineGuard   : pencocokan kata kunci sederhana (substring) -- cara paling umum/naif.
  * OffPlatformGuard: normalisasi angka tersamar (o8l2 / "nol delapan ..."), regex nomor
                      HP / rekening / tautan, dan frasa niat dengan batas kata.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

# ---------------------------------------------------------------- baseline


class BaselineGuard:
    """Kata kunci substring. Cepat tapi banyak salah tangkap ('wa' ada di 'wajah', 'warna')."""

    name = "baseline_kata_kunci"
    KEYWORDS = ("wa", "whatsapp", "transfer", "rekening", "dm", "nomor", "telegram")

    def is_flagged(self, text: str) -> bool:
        t = text.lower()
        return any(k in t for k in self.KEYWORDS)


# ---------------------------------------------------------------- detektor baru


@dataclass
class Finding:
    kind: str
    text: str
    weight: int


@dataclass
class ScanResult:
    score: int
    risk: str  # "aman" | "waspada" | "tinggi"
    findings: list[Finding] = field(default_factory=list)
    masked_text: str = ""

    @property
    def flagged(self) -> bool:
        return self.score >= OffPlatformGuard.FLAG_THRESHOLD


_NUMBER_WORDS = {
    "nol": "0", "kosong": "0", "satu": "1", "dua": "2", "tiga": "3", "empat": "4",
    "lima": "5", "enam": "6", "tujuh": "7", "delapan": "8", "sembilan": "9",
}
_LEET = str.maketrans({"o": "0", "O": "0", "l": "1", "I": "1", "i": "1", "|": "1"})

_PHONE = re.compile(r"(?<!\d)(?:\+?62|0)8\d{7,11}(?!\d)")
_DIGIT_RUN = re.compile(r"(?<!\d)\d{8,16}(?!\d)")
_OBFUSCATED_SPAN = re.compile(r"\+?[0-9oOlIi|](?:[0-9oOlIi|\s\-._]*[0-9oOlIi|])?")
_BANK_WORDS = re.compile(
    r"\b(bca|bri|bni|mandiri|bsi|cimb|permata|jago|seabank|blu|jenius|dana|gopay|ovo|"
    r"shopeepay|rek|rekening|norek|no\.?\s?rek|a\.?n\.?)\b"
)
_LINKS = [
    ("tautan_whatsapp", re.compile(r"wa\.me/|api\.whatsapp\.com|chat\.whatsapp\.com|wa\.link/"), 3),
    ("tautan_luar", re.compile(r"t\.me/|line\.me/|linktr\.ee/|bit\.ly/|s\.id/|tinyurl\.com/|lynk\.id/"), 2),
]
_EMAIL = re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.]{2,}\b")
_HANDLE = re.compile(r"(?<![\w@])@[a-z0-9_.]{3,30}\b")
_INTENT = [
    re.compile(p)
    for p in (
        r"\bdi\s?luar\s+(aplikasi|apl|platform|web|website|situs|deartra|sini|sistem)\b",
        r"\b(bayar|transaksi|lanjut|deal|order|pesan)\s+(di\s?luar|langsung)\b",
        r"\b(langsung|direct)\s+(transfer|tf|bayar|kirim\s+uang)\b",
        r"\b(transfer|tf)\s+(langsung|manual|ke\s+(rek|rekening|bca|bri|bni|mandiri|dana|gopay|ovo|aku|saya))\b",
        r"\bbiar\s+(ga|gak|nggak|ngga|tidak|tdk|ndak)\s+(kena\s+)?(potongan|potong|fee|biaya|komisi|admin)\b",
        r"\b(hindari|skip|lewati)\s+(fee|potongan|biaya\s+admin)\b",
        r"\b(lewat|via|pindah\s+ke|lanjut\s+(di|ke))\s+(wa|whatsapp|watsap|dm|ig|instagram|telegram|tele|line)\b",
        r"\b(chat|kontak|hubungi|japri|pc)\s+(aku|saya|gue|gw|ane)?\s*(di|ke|lewat|via)\s+(wa|whatsapp|watsap|dm|ig|instagram|telegram|tele|line)\b",
        r"\b(dm|chat|japri|pc)\s+(ig|instagram|wa|whatsapp|tele|telegram|line)\b",
        r"\b(save|simpan)\s+(nomor|no|nomer)\b",
        r"\bcancel\s+(order|pesanan)\s+(nya\s+)?(terus|lalu|trus)\b",
        r"\bkirim\s+(bukti\s+)?(tf|transfer)\s+ke\s+(wa|dm)\b",
    )
]


def _spelled_digits(text: str) -> list[tuple[str, str]]:
    """Rangkai kata bilangan berurutan ('nol delapan satu ...') menjadi (teks asli, deret angka)."""
    runs: list[tuple[str, str]] = []
    digits: list[str] = []
    start = end = 0
    for m in re.finditer(r"[a-z]+|\d", text.lower()):
        tok = m.group(0)
        val = _NUMBER_WORDS.get(tok) or (tok if tok.isdigit() else None)
        if val is not None:
            if not digits:
                start = m.start()
            digits.append(val)
            end = m.end()
        else:
            if len(digits) >= 8:
                runs.append((text[start:end], "".join(digits)))
            digits = []
    if len(digits) >= 8:
        runs.append((text[start:end], "".join(digits)))
    return runs


def _deobfuscated_numbers(text: str) -> list[tuple[str, str]]:
    """Ambil deret angka panjang walau disamarkan dengan spasi, strip, titik, atau huruf o/l/i."""
    out = []
    for m in _OBFUSCATED_SPAN.finditer(text):
        span = m.group(0)
        real_digits = sum(ch.isdigit() for ch in span)
        if real_digits < 6:
            continue
        cleaned = re.sub(r"[\s\-._]", "", span.translate(_LEET))
        if cleaned.lstrip("+").isdigit() and len(cleaned.lstrip("+")) >= 8:
            out.append((span, cleaned.lstrip("+")))
    return out


class OffPlatformGuard:
    name = "deartra_offplatform_guard"
    FLAG_THRESHOLD = 2

    def scan(self, text: str) -> ScanResult:
        t = text.lower()
        findings: list[Finding] = []
        spans_to_mask: list[str] = []

        # Nomor HP / rekening (termasuk yang disamarkan)
        numbers = _deobfuscated_numbers(text) + _spelled_digits(text)
        bank_context = bool(_BANK_WORDS.search(t))
        seen_digits: set[str] = set()
        for raw, digits in numbers:
            if digits in seen_digits:
                continue
            seen_digits.add(digits)
            if _PHONE.fullmatch(digits) or _PHONE.fullmatch("0" + digits[2:] if digits.startswith("62") else digits):
                findings.append(Finding("nomor_hp", raw, 3))
                spans_to_mask.append(raw)
            elif _DIGIT_RUN.fullmatch(digits) and bank_context:
                findings.append(Finding("nomor_rekening", raw, 3))
                spans_to_mask.append(raw)

        for kind, rx, w in _LINKS:
            for m in rx.finditer(t):
                findings.append(Finding(kind, m.group(0), w))
                spans_to_mask.append(m.group(0))

        for m in _EMAIL.finditer(text):
            findings.append(Finding("email", m.group(0), 2))
            spans_to_mask.append(m.group(0))

        has_intent = False
        for rx in _INTENT:
            m = rx.search(t)
            if m:
                findings.append(Finding("frasa_niat", m.group(0), 2))
                has_intent = True

        # Handle IG hanya dihitung bila disertai niat pindah platform (menyebut @artis referensi itu wajar).
        if has_intent:
            for m in _HANDLE.finditer(t):
                findings.append(Finding("akun_sosmed", m.group(0), 1))
                spans_to_mask.append(m.group(0))

        score = sum(f.weight for f in findings)
        risk = "tinggi" if score >= 3 else "waspada" if score >= self.FLAG_THRESHOLD else "aman"
        masked = text
        for s in sorted(set(spans_to_mask), key=len, reverse=True):
            masked = re.sub(re.escape(s), "[disembunyikan]", masked, flags=re.IGNORECASE)
        return ScanResult(score=score, risk=risk, findings=findings, masked_text=masked)

    def is_flagged(self, text: str) -> bool:
        return self.scan(text).flagged
