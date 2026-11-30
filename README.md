# DeArtra

Marketplace komisi karya seni. Klien memesan jasa artist, membayar lewat **DOKU**, dan dana **ditahan** sampai klien menyetujui karya. Setelah disetujui, saldo artist bisa ditarik. DeArtra mengambil komisi 10%.

> Proyek UAS IT in Financial Service — Prasetiya Mulya. Situs live di https://deartra.id memakai pembayaran DOKU production (Virtual Account); akun DOKU masih dalam review. Mode pembayaran diatur lewat secret di server, tanpa mengubah kode (lihat [docs/payment-modes.md](docs/payment-modes.md)). Demo offline di bawah tidak butuh akun atau kunci apa pun.

## Untuk penilai UAS: demo offline satu perintah

Butuh Python 3.10+. Tanpa kunci API, tanpa akun, tanpa internet selain untuk `pip install`. Jalankan di folder repo:

```bash
python -m pip install -r requirements.txt && python demo.py
```

- **Windows PowerShell 5** (bawaan Windows) tidak mengenal `&&`; pakai titik koma: `python -m pip install -r requirements.txt; python demo.py`. Kalau `python` tidak dikenali, ganti dengan `py`.
- **macOS/Linux:** kalau `python` tidak ada, pakai `python3`. Kalau pip menolak dengan pesan *externally-managed-environment*, buat venv dulu (`python3 -m venv .venv && . .venv/bin/activate`), lalu ulangi perintah di atas.
- **Tanpa instalasi sama sekali:** `python demo.py` tetap berjalan dengan angka yang sama, karena intinya hanya memakai pustaka standar Python. Yang dilewati hanya pembuatan grafik (butuh matplotlib); pytest hanya untuk uji otomatis.

Perintah itu menjalankan seluruh alur dan menulis angka ke folder `hasil/`:

| Bagian | Yang dijalankan | Keluaran |
|---|---|---|
| Alur persona | Nadia (ilustrator) & Raka (klien): pesan → bayar → dana **ditahan** → kirim hasil ber-watermark → setuju → dana cair 90/10; auto-release jika klien diam 3 hari; refund jika artist lewat tenggat | log di layar, `hasil/log_audit.jsonl` (data pribadi disamarkan) |
| Keamanan pembayaran | 10 uji: body diubah, tanda tangan palsu, Client-Id asing, nominal beda, replay, notifikasi ganda, otorisasi, log tanpa nomor HP utuh | `hasil/metrik.json → keamanan` |
| Anti-scam (sebelum vs sesudah) | Detektor ajakan transaksi di luar platform: baseline kata kunci vs `OffPlatformGuard` pada 500 pesan uji *held-out* | presisi, recall, F1, salah tangkap + `grafik_detektor.png` |
| Simulasi kerugian | Monte Carlo 10.000 komisi: DM + transfer manual vs escrow DeArtra | `hasil/metrik.json → simulasi` + `grafik_kerugian.png` |

- **Keterulangan:** seed tetap (`--seed 42`), jadi angka identik di setiap mesin. Opsi lain: `--n`, `--survey`, `--no-charts`.
- **Uji otomatis:** `python -m pytest` (31 uji). Uji backend produksi: `cd supabase/functions && deno task test`.
- **Parameter kerugian:** tidak ada survei, jadi simulasi memakai `ASUMSI_AWAL` (40% artist kena scam per tahun, 4 komisi per bulan, Rp250.000 per kejadian) yang ditandai sebagai asumsi di semua keluaran. Kalau kelak ada data nyata, taruh ekspor CSV di `riset/survei_artist.csv` lalu jalankan ulang.
- **Penanda kode:** `[CERMIN]` = logika yang disalin dari backend produksi (`supabase/functions`), `[BARU-UAS]` = fitur baru untuk UAS.
- **Versi daring:** https://deartra.id (pembayaran DOKU production lewat Virtual Account; akun DOKU masih direview).

## Isi repo

```
deartra/
├── web/                 Frontend React (Vite + Tailwind v4)
│   └── src/
│       ├── api/         ← SATU-SATUNYA pintu ke backend (Supabase + Edge Function)
│       ├── hooks/       useAuth, useAsync, useAction
│       ├── lib/         klien Supabase, format rupiah/tanggal, konstanta & label status
│       ├── components/  UI kit (ui.jsx), RequireAuth, ikon, bagian landing page
│       ├── layouts/     AppLayout (navbar aplikasi + banner mode pembayaran)
│       ├── pages/       halaman (fungsional, tampilan boleh dirombak)
│       └── routes.jsx   peta URL
├── supabase/
│   ├── migrations/      skema database, RLS, view saldo
│   └── functions/       Edge Functions: api (semua aksi) & doku-notification (webhook)
├── docs/                arsitektur, kontrak API, mode pembayaran
└── AGENTS.md            aturan untuk AI/dev yang mengerjakan UI
```

## Menjalankan di laptop

Butuh [Node.js 20+](https://nodejs.org). Backend sudah hidup di Supabase, jadi cukup jalankan frontend:

```bash
cd web
copy .env.example .env.local      # macOS/Linux: cp .env.example .env.local
npm install
npm run dev
```

Buka http://localhost:5173. Perintah lain (dari folder `web/`): `npm run build`, `npm run lint`, `npm run format`.

### Akun untuk mencoba

1. Daftar dua akun di `/daftar`: satu sebagai **Artist**, satu sebagai **Klien**.
   Supaya tidak perlu klik email konfirmasi saat testing, matikan *Authentication → Sign In / Providers → Email → Confirm email* di dashboard Supabase.
2. Artist: buka **Studio** → buat jasa.
3. Klien: buka **Jelajahi jasa** → pesan → bayar di halaman simulasi.
4. Artist: kirim karya di halaman pesanan → klien setujui → artist tarik saldo di Studio.
5. Jadikan akunmu admin (sekali saja), lewat *SQL Editor* Supabase:

   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'EMAIL_KAMU');
   ```

   Admin bisa membuka `/admin` untuk melihat semua order, memproses penarikan, dan membaca log notifikasi DOKU.

## Backend (Supabase)

| Bagian | Isi |
|---|---|
| Project | `lqcogbbpthjlhmmvhpce` (region Singapore) |
| Database | `profiles`, `services`, `orders`, `payments`, `payment_events`, `deliverables`, `order_events`, `ledger_entries`, `withdrawals`, view `artist_balances` |
| Keamanan | RLS di semua tabel. Browser **tidak bisa** menulis ke tabel uang; semua perubahan status & nominal lewat Edge Function `api` dengan service role. |
| Storage | bucket privat `deliverables` (maks 25 MB, path `{order_id}/{file}`) |
| Edge Functions | `api`, `doku-notification` (keduanya `verify_jwt = false`; `api` memeriksa token sendiri) |

Mengubah backend memakai [Supabase CLI](https://supabase.com/docs/guides/cli):

```bash
supabase link --project-ref lqcogbbpthjlhmmvhpce
supabase db push                        # terapkan migration baru
npm run functions:deploy                # dari root repo
supabase secrets set PAYMENT_MODE=sandbox DOKU_CLIENT_ID=... DOKU_SECRET_KEY=...
```

Uji unit tanda tangan DOKU: `cd supabase/functions && deno task test`.

## Deploy frontend

- **Staging / prototipe:** Vercel atau Cloudflare Pages, root directory `web`, build `npm run build`, output `dist`. Isi env `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` (nilainya ada di `web/.env.example`). `vercel.json` dan `public/_redirects` sudah mengatur agar semua URL diarahkan ke SPA.
- Domain: `staging.deartra.id` untuk prototipe, `deartra.id` saat live.
- Setelah deploy, set secret `APP_URL` di Supabase ke URL situs (dipakai untuk link kembali dari DOKU).

## Dokumentasi

- [docs/architecture.md](docs/architecture.md): alur order, status, dan buku besar saldo
- [docs/api.md](docs/api.md): daftar aksi Edge Function dan tabel yang boleh dibaca
- [docs/payment-modes.md](docs/payment-modes.md): mock → sandbox → production
- [AGENTS.md](AGENTS.md): aturan mengerjakan UI
