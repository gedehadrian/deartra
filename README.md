# DeArtra

Marketplace komisi karya seni. Klien memesan jasa artist, membayar lewat **DOKU**, dan dana **ditahan** sampai klien menyetujui karya. Setelah disetujui, saldo artist bisa ditarik. DeArtra mengambil komisi 10%.

> Situs live di https://deartra.id, dikelola PT Perorangan DeArtra Loka Karya. Pembayaran memakai DOKU production (Virtual Account); verifikasi akun DOKU masih berjalan. Mode pembayaran diatur lewat secret di server, tanpa mengubah kode (lihat [docs/payment-modes.md](docs/payment-modes.md)).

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
│   └── functions/       Edge Functions: api (semua aksi), doku-notification & didit-webhook (webhook)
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
4. Artist: kirim karya di halaman pesanan → klien setujui → artist tarik saldo di halaman **Saldo**.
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
| Database | 13 tabel, antara lain `profiles`, `services`, `orders`, `payments`, `payment_events`, `deliverables`, `order_events`, `ledger_entries`, `withdrawals`, `payout_accounts`, `artist_verifications`, `user_consents`, `complaints`; view `artist_balances` |
| Keamanan | RLS di semua tabel. Browser **tidak bisa** menulis ke tabel uang; semua perubahan status & nominal lewat Edge Function `api` dengan service role. |
| Storage | bucket privat `deliverables` (maks 25 MB, path `{order_id}/{file}`), bucket publik `service-media` (gambar jasa) |
| Edge Functions | `api`, `doku-notification`, `didit-webhook` (semua `verify_jwt = false`; `api` memeriksa token sendiri, webhook memeriksa tanda tangan) |

Mengubah backend memakai [Supabase CLI](https://supabase.com/docs/guides/cli):

```bash
supabase link --project-ref lqcogbbpthjlhmmvhpce
supabase db push                        # terapkan migration baru
npm run functions:deploy                # dari root repo
supabase secrets set PAYMENT_MODE=sandbox DOKU_CLIENT_ID=... DOKU_SECRET_KEY=...
```

Uji unit modul bersama (tanda tangan DOKU, Didit, privasi, bank): `cd supabase/functions && deno task test`.

## Deploy frontend

- **Staging / prototipe:** Vercel atau Cloudflare Pages, root directory `web`, build `npm run build`, output `dist`. Isi env `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` (nilainya ada di `web/.env.example`). `vercel.json` dan `public/_redirects` sudah mengatur agar semua URL diarahkan ke SPA.
- Domain: `staging.deartra.id` untuk prototipe, `deartra.id` saat live.
- Setelah deploy, set secret `APP_URL` di Supabase ke URL situs (dipakai untuk link kembali dari DOKU).

## Dokumentasi

- [docs/architecture.md](docs/architecture.md): alur order, status, dan buku besar saldo
- [docs/api.md](docs/api.md): daftar aksi Edge Function dan tabel yang boleh dibaca
- [docs/payment-modes.md](docs/payment-modes.md): mock → sandbox → production
- [AGENTS.md](AGENTS.md): aturan mengerjakan UI

## Arsip

Kode dan hasil tugas kuliah (demo offline Python, dataset, grafik, uji pytest) dipindah ke branch [`arsip-uas`](../../tree/arsip-uas). Branch `master` hanya berisi kode bisnis.
