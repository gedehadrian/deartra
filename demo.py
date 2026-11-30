"""DeArtra - demo offline satu perintah (UAS IT in Financial Service).

    pip install -r requirements.txt && python demo.py

Tanpa internet, tanpa kunci API. Menjalankan:
  1. Skenario persona di mesin escrow (alur bayar -> dana ditahan -> kirim hasil -> cair)
  2. Uji kontrol keamanan pembayaran (tanda tangan palsu, body diubah, replay, nominal beda)
  3. Evaluasi detektor anti-scam: baseline vs DeArtra (set uji held-out)
  4. Simulasi Monte Carlo kerugian: DM + transfer manual vs escrow DeArtra
Semua angka ditulis ke folder hasil/ dan identik setiap dijalankan (seed tetap).
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from deartra_offline import dataset, evaluate, simulate, survey
from deartra_offline.escrow import EscrowError, Marketplace
from deartra_offline.guard import BaselineGuard, OffPlatformGuard

ROOT = Path(__file__).resolve().parent


def rp(x: float) -> str:
    return "Rp" + f"{round(x):,}".replace(",", ".")


def line(title: str) -> None:
    print("\n" + "=" * 72 + f"\n{title}\n" + "=" * 72)


def scenario_persona(mk: Marketplace) -> dict:
    line("1) SKENARIO PERSONA - Nadia (ilustrator) & Raka (klien)")
    mk.register("nadia", "artist", "Nadia")
    mk.register("raka", "client", "Raka")
    mk.register("admin", "admin", "Admin DeArtra")
    svc = mk.create_service("nadia", "Ilustrasi karakter full render", 150_000, delivery_days=5)
    print(f"Nadia membuka jasa '{svc.title}' seharga {rp(svc.price)}")

    order, checkout = mk.create_order(
        "raka", svc.id, "Gambar OC aku style anime, background kota malam, ukuran 3000x4000 px"
    )
    print(f"Raka memesan -> order {order.code}, checkout {checkout['payment_url']} (hold_settlement={checkout['hold_settlement']})")
    headers, body = mk.gateway.notification(f"{order.code}-1")
    result = mk.handle_notification(headers, body)
    print(f"Notifikasi gateway bertanda tangan diterima -> {result}; status order: {order.status.value}")
    print(f"Saldo Nadia: {mk.artist_balance('nadia')} (masih ditahan, belum bisa ditarik)")

    mk.clock.advance(days=3)
    mk.deliver("nadia", order.id, "Hasil final sudah diunggah, preview ber-watermark", watermarked_preview=True)
    print(f"Nadia mengirim hasil (preview ber-watermark) -> {order.status.value}")
    mk.approve("raka", order.id)
    print(f"Raka menyetujui -> {order.status.value}; dana dirilis lewat gateway: {mk.gateway.released[-1]}")
    bal = mk.artist_balance("nadia")
    print(f"Nadia menerima {rp(bal['available'])} (90%), fee DeArtra {rp(order.fee)} (10%)")

    # Skenario perlindungan otomatis
    o2, _ = mk.create_order("raka", svc.id, "Fanart idol chibi, warna pastel, background polos")
    mk.handle_notification(*mk.gateway.notification(f"{o2.code}-1"))
    mk.deliver("nadia", o2.id, "Sudah selesai kak")
    mk.clock.advance(days=3)
    auto = mk.run_auto_release()
    print(f"[Perlindungan artist] Klien diam 3 hari -> auto-release: {len(auto)} order, status {o2.status.value}")

    o3, _ = mk.create_order("raka", svc.id, "Maskot brand kopi semi-realis untuk logo usaha")
    mk.handle_notification(*mk.gateway.notification(f"{o3.code}-1"))
    mk.clock.advance(days=8)
    mk.request_refund("raka", o3.id)
    print(f"[Perlindungan klien] Artist lewat tenggat + 2 hari -> refund: status {o3.status.value}")

    o4, _ = mk.create_order("raka", svc.id, "Kak bayar di luar aplikasi aja ya biar ga kena fee, chat aku di WA 0812-3456-7890")
    print(f"[Anti-scam] Brief berisi ajakan transaksi di luar platform -> flag {o4.flags}")
    print(f"           Brief yang disimpan: \"{o4.brief}\"")
    return {
        "order_selesai": order.code,
        "artist_diterima": bal["available"],
        "fee_platform": order.fee,
        "auto_release_status": o2.status.value,
        "refund_status": o3.status.value,
        "brief_flag": o4.flags,
    }


def scenario_security(mk: Marketplace) -> dict:
    line("2) KONTROL KEAMANAN PEMBAYARAN (Bagian 4)")
    svc = next(iter(mk.services.values()))
    order, _ = mk.create_order("raka", svc.id, "Uji keamanan: ilustrasi kucing oren chibi")
    inv = f"{order.code}-1"
    checks = {}

    h, b = mk.gateway.notification(inv)
    checks["body_diubah_ditolak"] = mk.handle_notification(h, b.replace('"SUCCESS"', '"SUCCESS" ')) == "invalid_signature"
    h2, b2 = mk.gateway.notification(inv)
    h2["Signature"] = "HMACSHA256=" + "A" * 44
    checks["tanda_tangan_palsu_ditolak"] = mk.handle_notification(h2, b2) == "invalid_signature"
    h3, b3 = mk.gateway.notification(inv)
    h3["Client-Id"] = "BRN-PENYERANG"
    checks["client_id_asing_ditolak"] = mk.handle_notification(h3, b3) == "invalid_signature"
    h4, b4 = mk.gateway.notification(inv, amount=1_000)
    checks["nominal_tidak_cocok_ditolak"] = mk.handle_notification(h4, b4) == "amount_mismatch"
    checks["order_tetap_belum_lunas"] = order.status.value == "awaiting_payment"
    h5, b5 = mk.gateway.notification(inv)
    first = mk.handle_notification(h5, b5)
    checks["replay_diabaikan"] = first == "paid" and mk.handle_notification(h5, b5) == "replay_ignored"
    h6, b6 = mk.gateway.notification(inv)
    checks["notifikasi_ganda_idempoten"] = mk.handle_notification(h6, b6) == "already_paid"
    checks["ledger_tidak_dobel"] = sum(1 for e in mk.ledger if e.order_id == order.id) == 1
    try:
        mk.approve("nadia", order.id)
        checks["artist_tidak_bisa_approve_sendiri"] = False
    except EscrowError:
        checks["artist_tidak_bisa_approve_sendiri"] = True
    checks["log_audit_tanpa_nomor_hp_utuh"] = not any("0812-3456-7890" in e["note"] or "081234567890" in e["note"] for e in mk.audit)
    for k, ok in checks.items():
        print(f"  [{'OK' if ok else 'GAGAL'}] {k}")
    return checks


def scenario_detector(seed: int, out: Path) -> dict:
    line("3) DETEKTOR ANTI-SCAM - sebelum (baseline) vs sesudah (DeArtra)")
    dev = dataset.generate("dev", 150, seed)
    test = dataset.generate("test", 250, seed)
    dataset.write_csv(dev, out / "dataset_pesan_dev.csv")
    dataset.write_csv(test, out / "dataset_pesan_uji.csv")
    res = {}
    print(f"Set uji held-out: {len(test)} pesan ({sum(l for _, l in test)} ajakan off-platform)")
    print(f"{'detektor':<28}{'presisi':>9}{'recall':>9}{'F1':>8}{'salah tangkap':>15}")
    for det in (BaselineGuard(), OffPlatformGuard()):
        m = evaluate.evaluate(det, test)
        res[det.name] = m.to_dict()
        print(f"{m.name:<28}{m.precision:>9.1%}{m.recall:>9.1%}{m.f1:>8.3f}{m.false_positive_rate:>15.1%}")
    res["contoh_kesalahan_deartra"] = evaluate.errors(OffPlatformGuard(), test, 3)
    return res


def scenario_simulation(params: survey.SurveyParams, n: int, seed: int) -> dict:
    line("4) SIMULASI KERUGIAN - DM + transfer manual vs escrow DeArtra")
    print(f"Sumber parameter: {params.source}")
    print(f"  peluang insiden per komisi = {params.p_incident_per_commission:.4f}, rata-rata rugi/insiden = {rp(params.mean_loss_per_incident)}")
    r = simulate.run(params, n=n, seed=seed)
    print(f"{rp(n)[2:]} komisi, nilai transaksi {rp(r.gmv)}")
    print(f"  Rugi per 1.000 komisi : DM {rp(r.loss_per_1000_dm)}  ->  DeArtra {rp(r.loss_per_1000_deartra)}  (turun {r.loss_reduction_pct}%)")
    print(f"  Rugi sbg % transaksi  : DM {r.loss_rate_dm_pct_of_gmv}%  ->  DeArtra {r.loss_rate_deartra_pct_of_gmv}%")
    print(f"  Fee platform (10%)    : {rp(r.platform_fee)}")
    return r.to_dict()


def write_charts(metrics: dict, out: Path) -> list[str]:
    try:
        import matplotlib

        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
    except Exception:
        print("(matplotlib tidak terpasang -> grafik dilewati; angka tetap lengkap di hasil/metrik.json)")
        return []
    files = []
    det = metrics["detektor"]
    names = ["Baseline\nkata kunci", "DeArtra\nguard"]
    keys = ["baseline_kata_kunci", "deartra_offplatform_guard"]
    fig, ax = plt.subplots(figsize=(6, 3.4))
    x = range(len(keys))
    for i, (metric, label) in enumerate([("precision", "Presisi"), ("recall", "Recall"), ("false_positive_rate", "Salah tangkap")]):
        vals = [det[k][metric] * 100 for k in keys]
        bars = ax.bar([j + (i - 1) * 0.26 for j in x], vals, width=0.26, label=label)
        ax.bar_label(bars, fmt="%.0f%%", fontsize=8)
    ax.set_xticks(list(x), names)
    ax.set_ylabel("%")
    ax.set_ylim(0, 110)
    ax.legend(fontsize=8, ncol=3, loc="upper center")
    ax.set_title("Detektor ajakan off-platform (set uji held-out)", fontsize=10)
    fig.tight_layout()
    fig.savefig(out / "grafik_detektor.png", dpi=160)
    files.append("grafik_detektor.png")

    sim = metrics["simulasi"]
    fig, ax = plt.subplots(figsize=(6, 3.2))
    bars = ax.bar(["DM + transfer manual", "Escrow DeArtra"], [sim["loss_per_1000_dm"], sim["loss_per_1000_deartra"]], color=["#c0392b", "#1e8449"])
    ax.bar_label(bars, labels=[rp(sim["loss_per_1000_dm"]), rp(sim["loss_per_1000_deartra"])], fontsize=9)
    ax.set_ylabel("Kerugian per 1.000 komisi (Rp)")
    ax.set_title(f"Simulasi Monte Carlo ({sim['n_commissions']:,} komisi, seed tetap)".replace(",", "."), fontsize=10)
    fig.tight_layout()
    fig.savefig(out / "grafik_kerugian.png", dpi=160)
    files.append("grafik_kerugian.png")
    return files


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser(description="Demo offline DeArtra")
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--n", type=int, default=10_000, help="jumlah komisi pada simulasi")
    ap.add_argument("--survey", type=Path, default=ROOT / "riset" / "survei_artist.csv")
    ap.add_argument("--out", type=Path, default=ROOT / "hasil")
    ap.add_argument("--no-charts", action="store_true")
    args = ap.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)

    mk = Marketplace()
    params = survey.load(args.survey)
    metrics = {
        "versi": "1.0.0",
        "seed": args.seed,
        "persona": scenario_persona(mk),
        "keamanan": scenario_security(mk),
        "detektor": scenario_detector(args.seed, args.out),
        "parameter_simulasi": params.to_dict(),
        "simulasi": scenario_simulation(params, args.n, args.seed),
    }
    (args.out / "metrik.json").write_text(json.dumps(metrics, indent=2, ensure_ascii=False), encoding="utf-8")
    with (args.out / "log_audit.jsonl").open("w", encoding="utf-8") as f:
        for e in mk.audit:
            f.write(json.dumps(e, ensure_ascii=False) + "\n")
    charts = [] if args.no_charts else write_charts(metrics, args.out)

    line("SELESAI")
    ok = all(metrics["keamanan"].values())
    print(f"Kontrol keamanan lulus: {sum(metrics['keamanan'].values())}/{len(metrics['keamanan'])}")
    print(f"Keluaran: {args.out / 'metrik.json'}, log_audit.jsonl, dataset CSV" + (f", {', '.join(charts)}" if charts else ""))
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
