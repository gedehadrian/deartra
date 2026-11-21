# Arsitektur DeArtra

## Gambaran besar

```
Browser (React SPA)
  │  baca tabel (RLS)            │  aksi: POST /functions/v1/api
  ▼                              ▼
Supabase Postgres  ◄──── Edge Function "api" (service role) ────►  DOKU Checkout API
  ▲                                                                 │
  └──────── Edge Function "doku-notification" ◄── notifikasi HTTP ──┘
Supabase Storage (bucket privat "deliverables")
```

- **Browser tidak pernah dipercaya untuk uang.** Ia hanya membaca data yang diizinkan RLS dan meminta aksi. Edge Function `api` memeriksa token, peran, dan status order sebelum mengubah apa pun.
- **Kunci DOKU hanya ada di secret Edge Function.** Frontend hanya memegang URL Supabase dan publishable key (publik).
- **Satu kode untuk tiga mode** (`mock`, `sandbox`, `production`), diatur lewat secret `PAYMENT_MODE`. Lihat [payment-modes.md](payment-modes.md).

## Alur order

```
Klien pesan ──► create_payment ──► order awaiting_payment + payment pending
                                   │
                    DOKU Checkout (atau halaman simulasi)
                                   │
       notifikasi DOKU / check_payment / mock_pay ──► markPaid()
                                   │   payment paid_held, order in_progress,
                                   │   ledger order_earning = pending
Artist upload ──► deliver ──► order delivered
                                   │
          ┌── request_revision ◄───┤ (selama jatah revisi masih ada)
          ▼                        │
     revision_requested ──► deliver lagi
                                   │
Klien setuju ──► approve ──► DOKU release settlement (sandbox/production)
                             payment released, order completed,
                             ledger order_earning = available
Artist ──► request_withdrawal ──► admin transfer manual ──► process_withdrawal
```

`markPaid()` bersifat **idempoten**: notifikasi DOKU yang datang berkali-kali, ditambah pengecekan manual, tidak akan membuat saldo dobel. Indeks unik `ledger_entries(order_id) where type = 'order_earning'` menjadi pengaman terakhir.

## Hold & Release (escrow DOKU)

Checkout dibuat dengan `additional_info.hold_settlement = true`, jadi DOKU menahan dana di akun DeArtra dan belum mencairkannya ke rekening. Saat klien menyetujui karya, server memanggil `POST /finance/v1/release` dengan `original_request_id` dari notifikasi pembayaran. Setelah itu DOKU mencairkan dana sesuai jadwal settlement. DeArtra kemudian meneruskan bagian artist (90%) lewat fitur penarikan.

## Buku besar saldo artist

Saldo tidak disimpan sebagai angka yang di-update, tetapi dihitung dari baris `ledger_entries`:

| Kejadian | Baris | Status |
|---|---|---|
| Order dibayar | `order_earning`, `+artist_amount` | `pending` |
| Klien menyetujui | (baris yang sama) | `available` |
| Artist minta tarik | `withdrawal`, `−amount` | `available` |
| Admin sudah transfer | (baris withdrawal) | `paid_out` |
| Admin menolak | (baris withdrawal) | `reversed` (tidak dihitung) |

View `artist_balances`:

- `pending` = jumlah baris berstatus `pending` (uang klien yang masih ditahan)
- `available` = jumlah baris berstatus `available` + `paid_out` (pendapatan disetujui dikurangi semua penarikan yang belum ditolak)
- `paid_out` = total penarikan yang sudah ditransfer

## Keamanan

- RLS aktif di semua tabel. Tabel uang (`orders`, `payments`, `ledger_entries`, `withdrawals`, `deliverables`, `order_events`, `payment_events`) tidak punya policy tulis untuk browser.
- Peran disimpan di `profiles.role`. Trigger `prevent_role_change` mencegah pengguna menaikkan perannya sendiri. Akun admin diangkat lewat SQL.
- Pendaftaran: trigger `handle_new_user` membuat profil dari metadata (`role` hanya boleh `client` atau `artist`).
- Storage `deliverables` privat: artist hanya bisa mengunggah ke folder order miliknya saat order sedang dikerjakan; unduhan memakai signed URL 10 menit.
- Notifikasi DOKU diverifikasi dengan HMAC-SHA256. Bila gagal, server memastikan lewat Check Status sebelum menandai lunas.

## Keterbatasan yang diketahui (untuk tahap berikutnya)

- Belum ada persetujuan otomatis bila klien diam (rencana: otomatis setujui 3 hari setelah karya dikirim, lewat pg_cron).
- Belum ada alur refund/sengketa. Status `refunded` sudah disiapkan di skema.
- Penarikan diproses manual oleh admin (transfer bank sendiri). Dua permintaan penarikan yang dikirim persis bersamaan secara teori bisa lolos pengecekan saldo; untuk skala prototipe ini aman, tetapi sebaiknya dipindah ke fungsi SQL dengan penguncian sebelum volume besar.
- Belum ada email notifikasi (rencana: Resend) dan halaman legal (S&K, kebijakan privasi).
