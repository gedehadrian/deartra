# Mode pembayaran: mock → sandbox → production

Kodenya sama untuk ketiga mode. Yang berubah hanya **secret Edge Function** di Supabase (*Dashboard → Edge Functions → Secrets*, atau `supabase secrets set ...`). Frontend membaca mode aktif dari aksi `config` dan menampilkan banner yang sesuai.

| Secret | mock | sandbox | production |
|---|---|---|---|
| `PAYMENT_MODE` | `mock` | `sandbox` | `production` |
| `DOKU_CLIENT_ID` | – | Client ID sandbox | Client ID production |
| `DOKU_SECRET_KEY` | – | Secret Key sandbox | Secret Key production |
| `DOKU_HOLD_SETTLEMENT` | – | `true` | `true` |
| `APP_URL` | URL frontend | URL frontend | `https://deartra.id` |

Opsional: `DOKU_PAYMENT_DUE_MINUTES` (default 60), `DOKU_NOTIFICATION_URL`, `DOKU_NOTIFICATION_TARGET` (default `/functions/v1/doku-notification`).

## 1. Mock (sekarang)

- Tidak menghubungi DOKU sama sekali. Tombol bayar membuka `/bayar-simulasi/{invoice}` dengan pilihan "berhasil" atau "gagal".
- Semua alur lain (escrow, revisi, saldo, penarikan) berjalan sungguhan di database.
- Cocok untuk pengembangan UI dan demo tanpa akun DOKU.

## 2. Sandbox (uji DOKU tanpa uang sungguhan)

1. Daftar akun sandbox di https://sandbox.doku.com dan ambil **Client ID** dan **Secret Key** (menu *Integration → API Keys*).
2. Di dashboard sandbox, set **Notification URL** untuk Checkout ke:
   `https://lqcogbbpthjlhmmvhpce.supabase.co/functions/v1/doku-notification`
3. Set secret:
   ```bash
   supabase secrets set PAYMENT_MODE=sandbox DOKU_CLIENT_ID=BRN-xxxx DOKU_SECRET_KEY=SK-xxxx APP_URL=https://staging.deartra.id
   ```
4. Pesan sesuatu di situs. Kamu akan diarahkan ke halaman DOKU sandbox. Bayar memakai simulator DOKU (VA/QRIS sandbox).
5. Cek `/admin` → *Log pembayaran*: harus ada notifikasi dengan `signature valid`. Order otomatis menjadi *Sedang dikerjakan*.
6. Setujui karya. Di log akan muncul event `release`. Kalau DOKU menolak release (fitur Hold & Release belum aktif di akunmu), sementara set `DOKU_HOLD_SETTLEMENT=false` lalu minta DOKU mengaktifkannya.

## 3. Production (uang sungguhan)

Syarat: akun DOKU sudah terverifikasi dan fitur **Hold & Release settlement** sudah aktif.

1. Ambil Client ID & Secret Key **production** dari dashboard DOKU.
2. Set Notification URL production ke URL yang sama seperti di atas.
3. ```bash
   supabase secrets set PAYMENT_MODE=production DOKU_CLIENT_ID=... DOKU_SECRET_KEY=... APP_URL=https://deartra.id
   ```
4. Uji satu transaksi kecil (mis. jasa Rp10.000) dari awal sampai penarikan.
5. Pertimbangkan upgrade Supabase ke Pro (backup harian, tidak di-pause saat sepi).

Pembayaran lama yang dibuat di mode sebelumnya tetap tercatat dengan kolom `mode`-nya sendiri, jadi data uji tidak tercampur dengan transaksi sungguhan. Sebelum live, sebaiknya kosongkan data uji.

## Catatan teknis DOKU

- API: Checkout non-SNAP `POST /checkout/v1/payment`, Check Status `GET /orders/v1/status/{invoice}`, Release `POST /finance/v1/release`.
- Host: `https://api-sandbox.doku.com` (sandbox) dan `https://api.doku.com` (production).
- Signature: `HMACSHA256=` + base64(HMAC-SHA256(secret, komponen)), dengan komponen `Client-Id`, `Request-Id`, `Request-Timestamp`, `Request-Target`, dan `Digest` (base64 SHA-256 body) untuk request ber-body. Implementasi ada di `supabase/functions/_shared/doku.ts`, diuji di `doku_test.ts`.
