# Kontrak API

Frontend berbicara ke backend lewat dua jalur, keduanya dibungkus di `web/src/api/`:

1. **Baca tabel** langsung via supabase-js. RLS menentukan baris yang boleh dilihat.
2. **Aksi** (semua yang mengubah status atau menyangkut uang) via Edge Function `api`:
   `POST /functions/v1/api` dengan body `{ "action": "...", ...payload }` dan header `Authorization: Bearer <access_token>` (supabase-js mengisinya otomatis).

Jawaban sukses berupa JSON. Jawaban gagal: `{ "error": "pesan berbahasa Indonesia" }` dengan status 400 (input salah), 401 (belum login), 403 (bukan haknya), 404, 409 (status order tidak cocok), atau 502 (DOKU menolak). Di frontend, semuanya menjadi `ApiError` dengan `message` siap tampil.

## Aksi Edge Function `api`

| Aksi | Siapa | Payload | Hasil | Fungsi frontend |
|---|---|---|---|---|
| `config` | publik | – | `{ mode, fee_percent }` | `getAppConfig()` |
| `create_payment` | klien | `{ service_id, brief }` (order baru) **atau** `{ order_id }` (bayar ulang) | `{ order_id, invoice_number, checkout_url, mode }` | `placeOrder()`, `retryPayment()` |
| `check_payment` | pihak order | `{ order_id }` | `{ status }`: `none`, `pending`, `paid_held`, `released`, `expired`, `failed` | `checkPayment()` |
| `mock_pay` | klien, mode mock saja | `{ invoice_number, outcome: 'success'|'failed' }` | `{ status: 'paid'|'failed', order_id }` | `payMock()` |
| `deliver` | artist | `{ order_id, file_path, note? }`, file sudah diunggah ke `deliverables/{order_id}/...` | `{ status: 'delivered' }` | `deliverWork()` (upload + aksi) |
| `request_revision` | klien | `{ order_id, note }` (min. 5 karakter) | `{ status: 'revision_requested' }` | `requestRevision()` |
| `approve` | klien | `{ order_id }` | `{ status: 'completed' }` | `approveOrder()` |
| `cancel` | klien | `{ order_id }`, hanya saat `awaiting_payment` | `{ status: 'cancelled' }` | `cancelOrder()` |
| `request_withdrawal` | artist | `{ amount, bank_name, account_number, account_name }` | `{ status: 'requested', id }` | `requestWithdrawal()` |
| `process_withdrawal` | admin | `{ withdrawal_id, decision: 'paid'|'rejected', note? }` | `{ status }` | `processWithdrawal()` |

Aturan yang ditegakkan server (UI cukup menampilkan pesannya):

- Brief minimal 10 karakter; tidak bisa memesan jasa sendiri; jasa harus aktif.
- Nominal order, komisi (`round(price × 10%)`), dan bagian artist dihitung server dari harga jasa saat dipesan.
- `deliver` hanya saat `in_progress` / `revision_requested`, dan file harus benar-benar ada di Storage.
- `request_revision` hanya saat `delivered` dan selama `revisions_used < revisions_allowed`.
- `approve` hanya saat `delivered`. Di mode sandbox/production, server memanggil DOKU *release settlement*.
- Penarikan minimal Rp10.000 dan tidak boleh melebihi saldo "bisa ditarik"; nomor rekening 5–20 digit.

## Webhook `doku-notification`

`POST /functions/v1/doku-notification`, dipanggil DOKU (bukan frontend). Server menyimpan setiap notifikasi ke `payment_events`, memverifikasi signature HMAC, lalu menandai pembayaran. Kalau signature tidak valid, server memastikan ulang lewat DOKU Check Status sebelum menandai lunas. Selalu menjawab HTTP 200 supaya DOKU tidak mengulang tanpa henti.

## Tabel yang boleh dibaca browser

| Tabel / view | Terlihat oleh | Kolom penting |
|---|---|---|
| `profiles` | semua | `id, display_name, bio, role` (yang boleh diubah pemilik: `display_name, bio`) |
| `services` | publik bila `is_active`; pemilik & admin semua | `id, artist_id, title, description, category, price, delivery_days, revisions, is_active` |
| `orders` | klien, artist pemilik, admin | `id, code, service_title, brief, amount, platform_fee, artist_amount, status, revisions_allowed, revisions_used, delivery_days, due_at, completed_at, created_at` |
| `payments` | pihak order, admin | `invoice_number, mode, status, amount, checkout_url, channel, expires_at, paid_at, released_at` |
| `deliverables` | pihak order, admin | `file_path, note, created_at` (unduh via `getDeliverableUrl`) |
| `order_events` | pihak order, admin | `type, note, actor_id, created_at` |
| `artist_balances` (view) | artist pemilik, admin | `pending, available, paid_out` |
| `withdrawals` | artist pemilik, admin | `amount, bank_name, account_number, account_name, status, admin_note, processed_at` |
| `payment_events` | admin | `source, invoice_number, signature_valid, body` |
| `ledger_entries` | artist pemilik, admin | dipakai internal oleh view saldo |

Satu-satunya tulisan langsung dari browser yang diizinkan RLS: `services` (artist pemilik) dan `profiles.display_name/bio` (pemilik). Fungsi untuk keduanya sudah ada di `src/api`.

## Nilai status

- **Order:** `awaiting_payment` → `in_progress` → `delivered` ⇄ `revision_requested` → `completed`. Bisa `cancelled` (sebelum bayar). `refunded` disiapkan untuk fitur sengketa.
- **Payment:** `pending` → `paid_held` → `released`; atau `expired` / `failed`. `refunded` disiapkan.
- **Withdrawal:** `requested` → `paid` / `rejected`.

Label tampilan untuk semua status ada di `web/src/lib/constants.js`.
