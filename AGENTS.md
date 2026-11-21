# AGENTS.md — aturan mengerjakan DeArtra

File ini untuk AI coding agent (ChatGPT/Codex, Claude, dll.) dan developer yang mendesain ulang **tampilan** DeArtra. Backend, alur uang, dan keamanan sudah jadi dan sudah diuji. Tugasmu adalah UI/UX. Baca sampai habis sebelum mengubah apa pun.

## Konteks singkat

DeArtra adalah marketplace komisi karya seni (Indonesia). Klien membayar lewat DOKU, dana ditahan, artist mengirim karya, klien menyetujui atau minta revisi, lalu saldo artist bisa ditarik. Komisi platform 10%. Bahasa antarmuka: **Bahasa Indonesia**, santai tapi sopan. Tidak ada konten dewasa (NSFW).

Stack: React 19, Vite 7, Tailwind CSS v4 (token di `web/src/index.css`), react-router-dom 7, @supabase/supabase-js 2. **JavaScript (JSX), bukan TypeScript.**

## Yang BOLEH kamu ubah

- Semua file di `web/src/pages/`, `web/src/components/` (termasuk `ui.jsx` dan `landing/`), `web/src/layouts/`, `web/src/index.css`, `web/index.html`, `web/public/`.
- Menambah komponen, halaman, ikon, animasi, gambar, font.
- Menambah library UI (mis. framer-motion, lucide-react, headless UI) bila perlu. Jangan menambah library state/data global (Redux, React Query, dll.) tanpa alasan kuat.

## Yang TIDAK BOLEH diubah (tanpa izin pemilik)

- `web/src/api/**`, `web/src/lib/supabase.js`, `web/src/hooks/useAuth.jsx`, `web/src/hooks/useAsync.js`
- `supabase/**` (migration, Edge Functions)
- Logika di `web/src/components/RequireAuth.jsx` dan daftar route di `web/src/routes.jsx` (boleh menambah route baru, jangan menghapus atau mengganti path yang ada, karena URL dipakai DOKU dan email).

Kalau UI butuh data yang belum tersedia di `src/api`, **jangan** query Supabase sendiri. Tulis catatan `// TODO(api): butuh ...` dan beri tahu pemilik.

## Aturan keras (keamanan & uang)

1. **Semua akses data lewat fungsi di `src/api`.** Jangan `import { supabase }` di halaman/komponen, jangan `supabase.from(...)` di luar `src/api`. ESLint akan menolak import `@supabase/supabase-js` di luar `src/api` dan `src/lib/supabase.js`.
2. **Jangan pernah menghitung nominal uang di browser untuk dikirim ke server.** Harga, komisi, `artist_amount`, saldo: semuanya dari server. UI hanya *menampilkan*. (Pratinjau "kamu terima Rp…" di form jasa boleh, karena hanya tampilan.)
3. **Jangan menulis langsung ke tabel** `orders`, `payments`, `ledger_entries`, `withdrawals`, `deliverables`, `order_events`. RLS memang menolak, tapi jangan dicoba. Perubahan status hanya lewat fungsi `src/api` (yang memanggil Edge Function).
4. Jangan menaruh kunci rahasia apa pun di frontend. Hanya `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` (keduanya publik).
5. Jangan menghapus banner mode pembayaran di `AppLayout` (memberi tahu pengguna bahwa ini simulasi/sandbox). Boleh didesain ulang.
6. Tombol yang memicu aksi uang (bayar, setujui, tarik saldo, tandai ditransfer) harus punya status loading dan tidak bisa diklik dua kali. Pakai `useAction()`.

## Cara memakai data di halaman

```jsx
import { useAsync, useAction } from '../hooks/useAsync.js'
import { getOrderDetail, approveOrder } from '../api/orders.js'

const { data, error, loading, reload } = useAsync(() => getOrderDetail(id), [id])
const [act, busy, actionError] = useAction()

<Button loading={busy === 'approve'} onClick={() => act('approve', async () => { await approveOrder(id); await reload() })}>
  Setujui karya
</Button>
```

- `data` bernilai `undefined` selama memuat pertama kali. Tampilkan `<Loading />`.
- Semua fungsi `src/api` melempar `ApiError` dengan `message` berbahasa Indonesia yang siap ditampilkan.
- Login & peran: `const { user, profile, role, signOut } = useAuth()`. `role` ∈ `client | artist | admin`.

## Fungsi API yang tersedia

Rinciannya di [docs/api.md](docs/api.md). Ringkasnya:

| Modul | Fungsi |
|---|---|
| `api/auth.js` | `signUp({email,password,displayName,role})`, `signIn({email,password})`, `signOut()`, `getProfile(id)`, `updateProfile(id,{displayName,bio})` |
| `api/services.js` | `listActiveServices()`, `getService(id)`, `listMyServices(artistId)`, `saveService(artistId, service)` |
| `api/orders.js` | `listMyOrders()`, `getOrderDetail(id)`, `placeOrder({serviceId,brief})`, `retryPayment(id)`, `checkPayment(id)`, `cancelOrder(id)`, `deliverWork(id,file,note)`, `requestRevision(id,note)`, `approveOrder(id)`, `getDeliverableUrl(path)`, `goToCheckout(url,mode,navigate)` |
| `api/payments.js` | `getAppConfig()`, `getPaymentByInvoice(invoice)`, `payMock(invoice,outcome)` |
| `api/wallet.js` | `getBalance(artistId)`, `listWithdrawals(artistId)`, `requestWithdrawal({amount,bankName,accountNumber,accountName})` |
| `api/admin.js` | `listAllOrders()`, `listAllWithdrawals()`, `listPaymentEvents()`, `processWithdrawal(id, 'paid'|'rejected', note)` |

Label & warna status sudah ada di `lib/constants.js` (`ORDER_STATUS`, `PAYMENT_STATUS`, `WITHDRAWAL_STATUS`, `ORDER_EVENT_LABEL`). Pakai itu, jangan menulis label sendiri. Format uang/tanggal: `formatRupiah`, `formatDate` dari `lib/format.js`.

## Halaman & alur yang wajib tetap berfungsi

| URL | Siapa | Isi minimal |
|---|---|---|
| `/` | publik | landing page |
| `/masuk`, `/daftar` | publik | login; daftar dengan pilihan peran Klien/Artist. Setelah login kembali ke `?next=` |
| `/jasa` | publik | katalog jasa aktif + filter kategori |
| `/jasa/:id` | publik (pesan = login) | detail jasa, rincian harga, form brief (min. 10 karakter) → `placeOrder` → `goToCheckout` |
| `/bayar-simulasi/:invoice` | klien | hanya mode mock: tombol "Bayar berhasil" / "Gagal" → `payMock` |
| `/pesanan` | login | daftar order sebagai klien maupun artist |
| `/pesanan/:id` | pihak order | status, pembayaran, karya, riwayat, dan **satu langkah berikutnya** sesuai status & peran (lihat tabel di bawah). Panggil `checkPayment(id)` saat halaman dibuka |
| `/studio` | artist | kartu saldo (ditahan / bisa ditarik / sudah ditransfer), kelola jasa, tarik saldo, riwayat penarikan, profil |
| `/admin` | admin | ringkasan, tabel order, proses penarikan, log notifikasi DOKU |

Langkah berikutnya di `/pesanan/:id`:

| Status order | Klien melihat | Artist melihat |
|---|---|---|
| `awaiting_payment` | Bayar sekarang (`retryPayment` → `goToCheckout`), Batalkan | Menunggu pembayaran klien |
| `in_progress` / `revision_requested` | Menunggu karya (tampilkan catatan revisi) | Upload karya (`deliverWork`) |
| `delivered` | Setujui (`approveOrder`) atau Minta revisi (`requestRevision`, tampilkan sisa jatah revisi) | Menunggu persetujuan |
| `completed` | Unduh karya | Saldo masuk "bisa ditarik" |
| `cancelled` / `refunded` | info saja | info saja |

## Desain

Arah desain lengkap ada di [docs/prompt-ui.md](docs/prompt-ui.md). Ringkasnya:

- Monokrom tinta di atas kertas (ink `#111110`, paper `#FFFFFF`, garis 1px) dengan **satu aksen** oranye bata `#C2410C` yang dipakai hemat. Karya artist adalah satu-satunya elemen berwarna penuh.
- Font: Instrument Sans (judul 700 dengan tracking rapat, teks isi) dan IBM Plex Mono 500 UPPERCASE (label, chip, status, angka uang).
- Sudut siku, blok hitam solid, chip berbentuk path (`/ jasa`), grid titik halus, ornamen halftone/dither.
- Animasi halus dan "tercetak": reveal dari dither, smooth scroll (lenis) di desktop, transisi antarhalaman singkat. Wajib menghormati `prefers-reduced-motion`, dan animasi di halaman transaksi dibuat minimal.
- Token warna dan font disimpan di `@theme` pada `web/src/index.css`. Token lama (`brand`, `ink`, `muted`, `line`, dll.) boleh diganti, asal semua pemakaiannya ikut diperbarui.
- Logo: `public/logo-deartra.svg` (gelap) dan `public/logo-deartra-white.svg` (untuk latar gelap).
- Mobile-first; semua halaman harus nyaman di lebar 360 px.
- Aksesibilitas: label di setiap input, kontras cukup, fokus terlihat, tombol bisa dipakai dengan keyboard.

## Sebelum selesai

```bash
cd web
npm run lint     # harus bersih
npm run build    # harus sukses
```

Uji manual alur penuh di mode mock: daftar artist → buat jasa → daftar klien → pesan → bayar simulasi → artist upload → minta revisi → upload lagi → setujui → artist tarik saldo → admin tandai ditransfer.
