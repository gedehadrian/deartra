"""[BARU-UAS] Simulasi Monte Carlo: komisi lewat DM + transfer manual vs lewat escrow DeArtra.

Seed tetap -> angka sama persis di setiap mesin (syarat keterulangan rubrik).
"""

from __future__ import annotations

import math
import random
from dataclasses import asdict, dataclass

from .escrow import PLATFORM_FEE_PERCENT
from .survey import PREVENTED_BY_ESCROW, SurveyParams


@dataclass
class SimResult:
    n_commissions: int
    gmv: int
    incidents_dm: int
    loss_dm: int
    incidents_deartra: int
    loss_deartra: int
    platform_fee: int
    loss_per_1000_dm: float
    loss_per_1000_deartra: float
    loss_reduction_pct: float
    loss_rate_dm_pct_of_gmv: float
    loss_rate_deartra_pct_of_gmv: float

    def to_dict(self) -> dict:
        return asdict(self)


def _price(rng: random.Random) -> int:
    # Median Rp150.000, sebaran lognormal, dibatasi Rp25.000 s.d. Rp2.000.000 (asumsi harga komisi ilustrasi).
    p = math.exp(rng.gauss(math.log(150_000), 0.6))
    return int(min(max(p, 25_000), 2_000_000) // 1000 * 1000)


def run(params: SurveyParams, n: int = 10_000, seed: int = 42) -> SimResult:
    rng = random.Random(seed)
    types = list(params.type_shares) or ["lainnya"]
    weights = [params.type_shares.get(t, 1.0) for t in types]
    gmv = loss_dm = loss_de = inc_dm = inc_de = fee = 0
    for _ in range(n):
        price = _price(rng)
        gmv += price
        fee += round(price * PLATFORM_FEE_PERCENT / 100)
        if rng.random() < params.p_incident_per_commission:
            kind = rng.choices(types, weights)[0]
            # Kerugian per insiden: pakai rata-rata dari parameter (asumsi atau data), dibatasi harga order (tidak bisa rugi > nilai order x 1,5).
            loss = int(min(params.mean_loss_per_incident * rng.uniform(0.5, 1.5), price * 1.5))
            inc_dm += 1
            loss_dm += loss
            if not PREVENTED_BY_ESCROW.get(kind, False):
                inc_de += 1
                loss_de += loss
    return SimResult(
        n_commissions=n,
        gmv=gmv,
        incidents_dm=inc_dm,
        loss_dm=loss_dm,
        incidents_deartra=inc_de,
        loss_deartra=loss_de,
        platform_fee=fee,
        loss_per_1000_dm=round(loss_dm / n * 1000),
        loss_per_1000_deartra=round(loss_de / n * 1000),
        loss_reduction_pct=round(100 * (1 - loss_de / loss_dm), 1) if loss_dm else 0.0,
        loss_rate_dm_pct_of_gmv=round(100 * loss_dm / gmv, 2),
        loss_rate_deartra_pct_of_gmv=round(100 * loss_de / gmv, 2),
    )
