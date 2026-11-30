"""Angka utama harus bisa diproduksi ulang persis (syarat rubrik: selisih < 1%)."""

from pathlib import Path

from deartra_offline import dataset, evaluate, simulate, survey
from deartra_offline.guard import BaselineGuard, OffPlatformGuard


def test_dataset_deterministik():
    assert dataset.generate("test", 50, 42) == dataset.generate("test", 50, 42)
    assert dataset.generate("test", 50, 42) != dataset.generate("test", 50, 7)


def test_metrik_detektor_set_uji_tetap():
    test = dataset.generate("test", 250, 42)
    new = evaluate.evaluate(OffPlatformGuard(), test)
    base = evaluate.evaluate(BaselineGuard(), test)
    assert (new.tp, new.fp, new.fn) == (205, 20, 45)
    assert new.f1 > 0.85 and base.f1 < 0.55
    assert new.false_positive_rate < base.false_positive_rate


def test_simulasi_sama_untuk_seed_sama():
    a = simulate.run(survey.ASUMSI_AWAL, n=2_000, seed=42)
    b = simulate.run(survey.ASUMSI_AWAL, n=2_000, seed=42)
    c = simulate.run(survey.ASUMSI_AWAL, n=2_000, seed=1)
    assert a == b
    assert a != c
    assert a.loss_deartra <= a.loss_dm


def test_loader_survei_membaca_ekspor_google_form(tmp_path: Path):
    csv_text = (
        "Timestamp,Kamu,Komisi per bulan,Biasanya lewat mana?,Dalam 12 bulan terakhir pernah kena penipuan atau masalah pembayaran saat komisi?,"
        "Jenisnya,Total kerugian 12 bulan terakhir,Waktu yang habis tiap bulan untuk cek transfer atau nagih,Fee yang masih wajar,Seberapa mungkin kamu pakai platform seperti itu?\n"
        '1,Artist/ilustrator,3–5,"IG DM, WhatsApp",Ya,"Klien kabur setelah hasil dikirim, Bukti transfer palsu",250–500rb,1–3 jam,8–10%,4\n'
        "2,Artist/ilustrator,6–10,IG DM,Tidak,,Rp0,<1 jam,≤5%,3\n"
        "3,Klien,1–2,IG DM,Ya,Artist kabur setelah DP,<100rb,<1 jam,5–8%,5\n"
    )
    p = tmp_path / "survei.csv"
    p.write_text(csv_text, encoding="utf-8")
    params = survey.load(p)
    assert params.n_respondents == 2  # responden 'Klien' tidak dihitung sebagai artist
    assert params.scam_rate_12m == 0.5
    assert params.mean_loss_per_incident == 375_000
    assert abs(params.p_incident_per_commission - 1 / ((4 + 8) * 12)) < 1e-9
    assert params.type_shares == {"bukti transfer palsu": 0.5, "klien kabur setelah hasil dikirim": 0.5}
    assert params.ig_dm_share == 1.0
