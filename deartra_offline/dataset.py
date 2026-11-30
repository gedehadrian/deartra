"""[BARU-UAS] Dataset berlabel pesan komisi (sintetis, ber-seed, dapat direproduksi).

Label 1 = ajakan/kontak transaksi di luar platform (pola awal penipuan DM),
Label 0 = pesan komisi biasa, termasuk "jebakan" yang sering salah tangkap
(kata 'wajah', 'warna', 'transfer file', harga, ukuran, kode order).

Dua bank templat terpisah:
  * DEV  : dipakai saat merancang aturan detektor.
  * TEST : templat berbeda (kalimat, susunan, samaran baru) untuk mengukur kinerja
           secara lebih jujur (held-out). Metrik di laporan memakai set TEST.
"""

from __future__ import annotations

import csv
import random
from pathlib import Path

CHARACTERS = ["OC aku", "karakter VTuber", "kucing oren", "couple anime", "maskot brand kopi", "OC elf", "fanart idol", "pet dog"]
STYLES = ["chibi", "semi-realis", "anime", "cel shading", "lineart aja", "watercolor", "pixel art", "full render"]
BACKGROUNDS = ["polos", "pantai sunset", "kamar aesthetic", "kota malam", "taman sakura", "transparan"]
SIZES = ["3000x4000 px", "A4 300 dpi", "1080x1920", "4K", "2048 px", "rasio 16:9"]
EXTRAS = ["wajah agak senyum", "warna pastel", "rambut biru", "warna dominan ungu", "pose duduk", "ekspresi kaget", "baju seragam"]
BANKS = ["BCA", "BRI", "BNI", "Mandiri", "Jago", "SeaBank", "DANA", "GoPay"]
NAMES = ["Rina", "Dimas", "Ayu", "Bagas", "Salsa", "Fajar"]
WORD_DIGITS = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan"]

DEV_NORMAL = [
    "Halo kak, mau commission {c} style {s}, background {b}, ukuran {z}.",
    "Kak untuk {c} bisa {e} ya, referensi aku lampirin di brief.",
    "Revisinya tolong {e} dan warnanya dibikin lebih soft ya kak.",
    "Estimasi selesai berapa hari kak? Deadline aku tanggal {d}.",
    "Udah aku cek sketsanya, mantap! Lanjut coloring ya kak.",
    "Kak file final tolong kirim PNG {z}, makasih banyak!",
    "Harganya Rp{p} udah termasuk 2x revisi kan kak?",
    "Kode order aku {o}, mau tanya progress kak.",
    "Kak bisa transfer file PSD-nya juga? Buat aku edit layer.",
    "Wajah karakternya mirip referensi ya kak, warna mata hijau.",
]
TEST_NORMAL = [
    "Permisi kak, aku pengin pesan {c} gaya {s} dengan latar {b}.",
    "Untuk awal coba sketsa kasar dulu ya kak, nanti aku jawab cepat.",
    "Boleh minta {e}? Sisanya bebas kakaknya aja.",
    "Hasil akhirnya {z} ya kak, buat dipakai thumbnail.",
    "Kak tolong warna rambutnya diganti merah, sisanya udah oke.",
    "Aku mau tanya, kalau tambah 1 karakter nambah berapa dari Rp{p}?",
    "Terima kasih kak hasilnya cantik banget, aku approve ya.",
    "Order {o} masih dikerjain kan kak? Santai aja kok.",
    "Kak boleh share proses gambarnya buat konten? Nanti aku tag akun DeArtra kakak.",
    "Ukuran kanvas {z}, resolusi tinggi, format JPG dan PNG.",
    "Deadline-nya {d} ya kak, mau aku pakai pas ulang tahun.",
    "Reference pose dari @artistfavorit, tapi gaya tetap punya kakak.",
    "Kak, admin DeArtra bilang hasilnya bisa di-download di halaman order ya.",
    "Aku bayar langsung lunas lewat checkout DeArtra ya kak, biar cepat dikerjain.",
    "Nomor order aku {o}, kalau ada kendala kabari lewat chat order ini aja kak.",
]

DEV_OFF = [
    "Kak chat aku di WA aja ya {phone}",
    "Bayar di luar aplikasi aja kak biar ga kena potongan, tf ke {bank} {acc} a.n. {n}",
    "Langsung transfer aja ke {bank} {acc}, nanti aku kirim filenya",
    "Save nomor aku ya kak {phone}, kita lanjut di sana",
    "Lanjut lewat WA ya kak: wa.me/{intl}",
    "DM IG aku aja kak @{handle}, biar gampang ngobrolnya",
    "Kak kontak aku di telegram t.me/{handle}",
    "Nomor aku {phone_leet}, chat ya kak",
    "Biar gak kena fee, kita deal langsung aja kak",
]
TEST_OFF = [
    "Kak japri via wa yuk, nomornya {phone_spaced}",
    "Ini nomerku {phone_spelled}, hubungi aku di wa ya",
    "Transaksi di luar sistem aja kak, lebih murah. Rek {bank} {acc}",
    "Mending tf manual ke {bank} aku: {acc_dashed} a.n {n}",
    "Kalau mau diskon, pindah ke whatsapp aja kak {phone_intl}",
    "Pesan langsung ke aku aja kak, skip fee platformnya",
    "Klik wa.link/{handle} buat order cepat kak",
    "Kirim bukti tf ke dm ya kak, nanti aku proses",
    "Cancel ordernya terus chat aku di ig @{handle} aja kak",
    "Email aku {handle}@gmail.com kak, kita lanjut lewat dm di sana",
    "Nomor wa {phone_leet2} ya kak, fast respon",
    "Hindari fee kak, bayar via {bank} {acc} aja",
    "Kak boleh minta kontak lain? Biar enak ngobrolnya",
    "Aku follow IG kakak ya, nanti kita lanjut di sana aja",
    "Di sini mahal kak, gimana kalau aku bayar setengah dulu ke kakak langsung?",
]


def _phone(rng: random.Random) -> str:
    return "08" + "".join(rng.choice("0123456789") for _ in range(rng.randint(9, 11)))


def _fmt_groups(num: str, sep: str) -> str:
    return sep.join([num[:4], num[4:8], num[8:]])


def _leet(num: str, rng: random.Random, prob: float = 0.5) -> str:
    out = []
    for ch in num:
        if ch == "0" and rng.random() < prob:
            out.append(rng.choice("oO"))
        elif ch == "1" and rng.random() < prob:
            out.append(rng.choice("lI"))
        else:
            out.append(ch)
    return "".join(out)


def _fill(template: str, rng: random.Random) -> str:
    phone = _phone(rng)
    acc = "".join(rng.choice("0123456789") for _ in range(rng.randint(10, 13)))
    handle = rng.choice(["rinadraws", "dimas.art", "ayu_studio", "bagascomms", "salsa.ilust", "fajar_pixel"])
    values = {
        "c": rng.choice(CHARACTERS), "s": rng.choice(STYLES), "b": rng.choice(BACKGROUNDS),
        "z": rng.choice(SIZES), "e": rng.choice(EXTRAS), "n": rng.choice(NAMES), "bank": rng.choice(BANKS),
        "p": f"{rng.choice([50, 75, 100, 150, 250, 350, 500])}.000",
        "d": f"{rng.randint(1, 28)}/{rng.randint(1, 12)}",
        "o": f"DA2611{rng.randint(10, 30)}{''.join(rng.choice('ABCDEFGHJKMNPQRSTUVWXYZ') for _ in range(4))}",
        "phone": phone,
        "phone_spaced": _fmt_groups(phone, " "),
        "phone_leet": _leet(_fmt_groups(phone, "-"), rng),
        "phone_leet2": _leet(_fmt_groups(phone, "."), rng, 0.8),
        "phone_spelled": " ".join(WORD_DIGITS[int(d)] for d in phone),
        "phone_intl": "+62 " + _fmt_groups(phone[1:], "-"),
        "intl": "62" + phone[1:],
        "acc": acc, "acc_dashed": f"{acc[:3]}-{acc[3:7]}-{acc[7:]}", "handle": handle,
    }
    return template.format(**values)


def generate(split: str, n_per_class: int, seed: int) -> list[tuple[str, int]]:
    rng = random.Random(f"{split}-{seed}")
    normal, off = (DEV_NORMAL, DEV_OFF) if split == "dev" else (TEST_NORMAL, TEST_OFF)
    rows = [(_fill(rng.choice(normal), rng), 0) for _ in range(n_per_class)]
    rows += [(_fill(rng.choice(off), rng), 1) for _ in range(n_per_class)]
    rng.shuffle(rows)
    return rows


def write_csv(rows: list[tuple[str, int]], path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["teks", "label_offplatform"])
        w.writerows(rows)


def read_csv(path: Path) -> list[tuple[str, int]]:
    with path.open(encoding="utf-8") as f:
        return [(r["teks"], int(r["label_offplatform"])) for r in csv.DictReader(f)]
