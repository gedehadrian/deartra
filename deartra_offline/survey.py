"""[BARU-UAS] Parameter simulasi kerugian.

UAS ini tidak memakai survei: simulasi memakai ASUMSI_AWAL, yang ditandai jelas sebagai asumsi
(bukan data) di semua keluaran. Kalau kelak ada data nyata (ekspor CSV Google Form), taruh di
riset/survei_artist.csv lalu jalankan ulang; fungsi load() di bawah akan memakainya.
"""

from __future__ import annotations

import csv
from dataclasses import asdict, dataclass, field
from pathlib import Path

LOSS_MIDPOINT = {"rp0": 0, "<100rb": 50_000, "100–250rb": 175_000, "100-250rb": 175_000,
                 "250–500rb": 375_000, "250-500rb": 375_000, "500rb–1jt": 750_000,
                 "500rb-1jt": 750_000, ">1jt": 1_250_000}
COMMISSIONS_MIDPOINT = {"0": 0, "1–2": 1.5, "1-2": 1.5, "3–5": 4, "3-5": 4, "6–10": 8, "6-10": 8, ">10": 12}
HOURS_MIDPOINT = {"<1 jam": 0.5, "1–3 jam": 2, "1-3 jam": 2, "3–5 jam": 4, "3-5 jam": 4, ">5 jam": 6}

# Jenis insiden dan apakah escrow DeArtra mencegahnya (alasan di laporan Bagian 3).
PREVENTED_BY_ESCROW = {
    "klien kabur setelah hasil dikirim": True,   # dana dibayar di muka & ditahan; auto-release
    "bukti transfer palsu": True,                # lunas hanya lewat notifikasi bertanda tangan
    "artist kabur setelah dp": True,             # refund otomatis setelah tenggat + masa tenggang
    "karya dipakai tanpa bayar": True,           # bayar sebelum dikerjakan; preview ber-watermark
    "akun palsu meniru artist": False,           # bisa terjadi di luar platform -> tidak dihitung tercegah
    "lainnya": False,
}


@dataclass
class SurveyParams:
    source: str
    n_respondents: int
    scam_rate_12m: float          # porsi responden yang pernah kena dalam 12 bulan
    commissions_per_month: float  # rata-rata
    p_incident_per_commission: float
    mean_loss_per_incident: float
    type_shares: dict[str, float] = field(default_factory=dict)
    ig_dm_share: float = 0.0
    hours_admin_per_month: float = 0.0
    fee_acceptance: dict[str, float] = field(default_factory=dict)
    adoption_score_mean: float = 0.0

    def to_dict(self) -> dict:
        return asdict(self)


ASUMSI_AWAL = SurveyParams(
    source="ASUMSI_AWAL (tanpa survei; nilainya di deartra_offline/survey.py, alasannya di laporan Bagian 1)",
    n_respondents=0,
    scam_rate_12m=0.40,
    commissions_per_month=4,
    p_incident_per_commission=0.40 / 48,
    mean_loss_per_incident=250_000,
    type_shares={"klien kabur setelah hasil dikirim": 0.35, "bukti transfer palsu": 0.20,
                 "artist kabur setelah dp": 0.15, "karya dipakai tanpa bayar": 0.15,
                 "akun palsu meniru artist": 0.10, "lainnya": 0.05},
    ig_dm_share=0.8,
    hours_admin_per_month=2,
)


def _col(headers: list[str], *needles: str) -> str | None:
    for h in headers:
        hl = h.lower()
        if all(n in hl for n in needles):
            return h
    return None


def _norm(v: str) -> str:
    return v.strip().lower().replace(" ", "").replace("rp", "rp")


def load(path: Path) -> SurveyParams:
    if not path.exists():
        return ASUMSI_AWAL
    with path.open(encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))
    if not rows:
        return ASUMSI_AWAL
    headers = list(rows[0].keys())
    c_role = _col(headers, "kamu")
    c_count = _col(headers, "komisi", "bulan")
    c_channel = _col(headers, "lewat mana")
    c_scam = _col(headers, "pernah kena")
    c_type = _col(headers, "jenis")
    c_loss = _col(headers, "kerugian")
    c_hours = _col(headers, "waktu")
    c_fee = _col(headers, "fee")
    c_adopt = _col(headers, "seberapa mungkin")

    artists = [r for r in rows if not c_role or "klien" != (r.get(c_role, "").strip().lower())]
    n = len(artists)
    yes = [r for r in artists if c_scam and r.get(c_scam, "").strip().lower().startswith("ya")]
    per_month = [COMMISSIONS_MIDPOINT.get(r.get(c_count, "").strip().replace(" ", ""), 0) for r in artists] if c_count else [0]
    total_commissions_year = sum(per_month) * 12
    losses = [LOSS_MIDPOINT.get(_norm(r.get(c_loss, "")), 0) for r in yes] if c_loss else []
    type_counts: dict[str, int] = {}
    for r in yes:
        for t in (r.get(c_type, "") if c_type else "").split(","):
            t = t.strip().lower()
            if t:
                key = next((k for k in PREVENTED_BY_ESCROW if k in t), "lainnya")
                type_counts[key] = type_counts.get(key, 0) + 1
    total_types = sum(type_counts.values()) or 1
    hours = [HOURS_MIDPOINT.get(r.get(c_hours, "").strip(), 0) for r in artists] if c_hours else []
    fee_counts: dict[str, int] = {}
    for r in artists:
        if c_fee and r.get(c_fee):
            fee_counts[r[c_fee].strip()] = fee_counts.get(r[c_fee].strip(), 0) + 1
    adopt = [int(r[c_adopt]) for r in artists if c_adopt and r.get(c_adopt, "").strip().isdigit()]
    ig = [r for r in artists if c_channel and "ig dm" in r.get(c_channel, "").lower()]

    return SurveyParams(
        source=f"Survei artist ({path.name}), n={n}",
        n_respondents=n,
        scam_rate_12m=len(yes) / n if n else 0.0,
        commissions_per_month=sum(per_month) / n if n else 0.0,
        # Batas bawah: tiap responden 'Ya' dianggap minimal 1 insiden per tahun.
        p_incident_per_commission=len(yes) / total_commissions_year if total_commissions_year else 0.0,
        mean_loss_per_incident=sum(losses) / len(losses) if losses else 0.0,
        type_shares={k: v / total_types for k, v in sorted(type_counts.items())},
        ig_dm_share=len(ig) / n if n else 0.0,
        hours_admin_per_month=sum(hours) / len(hours) if hours else 0.0,
        fee_acceptance={k: v / n for k, v in sorted(fee_counts.items())} if n else {},
        adoption_score_mean=sum(adopt) / len(adopt) if adopt else 0.0,
    )
