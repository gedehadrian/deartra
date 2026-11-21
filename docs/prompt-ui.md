Kamu senior frontend engineer sekaligus designer. Tugasmu mendesain ulang **seluruh tampilan dan animasi** website DeArtra di repo ini, yaitu landing page dan semua halaman aplikasi. Logika bisnis, database, dan alur pembayaran sudah jadi dan sudah diuji. Jangan diubah.

## Tentang DeArtra

DeArtra adalah marketplace jasa komisi karya seni digital di Indonesia. Domainnya deartra.id, tapi situsnya belum online. Sekarang masih jalan di localhost.

- **Klien** memilih jasa dari artist, misalnya Ilustrasi Karakter, Avatar & Foto Profil, Chibi, Background & Scenery, Emote & Stiker, atau Reference Sheet Karakter. Klien menulis brief, lalu membayar penuh lewat payment gateway DOKU (QRIS, Virtual Account, e-wallet).
- Dana **ditahan** oleh DeArtra (escrow). **Artist** mengerjakan pesanan lalu mengirim file karya. Klien bisa minta revisi sesuai jatah, lalu menyetujui hasilnya.
- Setelah disetujui, 90% masuk ke saldo artist (komisi DeArtra 10%) dan bisa ditarik ke rekening. **Admin** memproses penarikan dan memantau transaksi.
- Ada tiga peran: Klien, Artist, Admin. Tidak ada konten dewasa.
- Ini proyek tugas akhir mata kuliah IT in Finance. Pembayaran masih mode simulasi. Nanti diganti ke DOKU sandbox lalu produksi tanpa mengubah UI.
- Kesan yang harus muncul: **terpercaya untuk transaksi uang**, tapi tetap dekat dengan komunitas seni. Semua teks Bahasa Indonesia, santai tapi sopan.

## Repo

- `web/`: React 19, Vite 7, Tailwind CSS v4, react-router 7, JavaScript (bukan TypeScript). Folder ini yang kamu kerjakan.
- `supabase/`: database dan Edge Functions. **Jangan diubah.**
- `AGENTS.md`: aturan wajib. Baca sampai habis sebelum mulai.
- `.agents/skills/` (kalau tersedia), pakai skill berikut:
  - `web-design-guidelines` untuk audit UI
  - `vercel-react-view-transitions` untuk transisi halaman
  - `vercel-composition-patterns` untuk struktur komponen
  - `vercel-react-best-practices` untuk performa
- Menjalankan: `cd web`, `npm install`, `npm run dev`, lalu buka http://localhost:5173.

## Aturan keras

1. Semua data hanya lewat fungsi di `web/src/api/`. Jangan import Supabase di halaman atau komponen.
2. Jangan ubah `web/src/api/`, `web/src/hooks/`, `web/src/lib/supabase.js`, dan `supabase/`.
3. Jangan menghitung nominal uang di browser. Harga, komisi, dan saldo hanya ditampilkan dari server.
4. Semua route di `web/src/routes.jsx` tetap ada dan berfungsi. Logika `RequireAuth` tetap.
5. Banner mode pembayaran (simulasi/sandbox) tetap ada. Boleh didesain ulang.
6. Tombol aksi uang (bayar, setujui, tarik saldo, tandai ditransfer) wajib punya status loading dan tidak bisa diklik dua kali. Pakai `useAction()`.
7. Jangan menambah janji atau fitur baru di teks, misalnya soal refund atau jaminan. Teks di `web/src/data/content.js` boleh dipoles, tapi isinya tetap.

## Referensi rasa: https://kovalseo.com

Buka situs itu kalau bisa. Ambil **bahasa visual dan animasinya** saja. Jangan menyalin teks, logo, ilustrasi, susunan halaman persis, atau kodenya. DeArtra harus terasa seperti produknya sendiri.

Rasanya monokrom, presisi, seperti alat teknis yang "dicetak", dengan tekstur titik halftone. Ini cocok untuk DeArtra karena halftone adalah teknik cetak (sablon, risograph) yang dekat dengan dunia seni. UI yang monokrom juga membuat karya artist menjadi satu-satunya elemen berwarna penuh.

**Warna**
- Ink `#111110` di atas paper `#FFFFFF`. Garis 1px.
- **Satu aksen saja:** oranye bata `#C2410C`. Pakai hemat, hanya untuk satu kata di headline, status yang butuh tindakan, dan langkah aktif.
- Thumbnail karya tampil berwarna penuh.

**Tipografi**
- Judul: Instrument Sans 700, letter-spacing sekitar -0.03em. Hero 56–72px di desktop, sekitar 40px di mobile.
- Label, chip, status, harga, kode order: IBM Plex Mono 500, UPPERCASE, tracking sekitar 0.12em.
- Teks isi: Instrument Sans 16px.

**Bentuk & komponen**
- Sudut siku (radius 0), border 1px, blok hitam solid, tanpa bayangan lembut.
- **Chip berbentuk path:** kotak hitam kecil berisi `/` menempel pada label mono bergaris (`/ jasa`, `/ pesanan`, `/ studio`).
- **Tombol utama:** blok hitam dengan celah putih tipis yang memisahkan potongan kecil di kiri. Tombol sekunder: garis 1px.
- **Eyebrow:** label mono di kotak hitam diikuti kalimat mono pendek, lalu headline besar.
- **Input:** garis bawah dengan prefiks mono di kotak hitam (`/jasa`, `Rp`).
- **Status:** deret kotak kecil. Hitam berarti sudah lewat, oranye berarti sekarang, bergaris berarti belum.

**Tekstur**
- Grid titik halus di seluruh halaman.
- Teks display besar, angka langkah, panah, dan ornamen garis miring dirender sebagai pola titik halftone, pakai SVG pattern atau CSS mask.
- Ilustrasi berupa mockup UI wireframe di kotak bergaris (kartu order, timeline, struk harga), bukan foto stok.

## Animasi

- Smooth scroll `lenis`, hanya di perangkat dengan pointer halus. Matikan di layar sentuh dan saat `prefers-reduced-motion`.
- Reveal saat scroll: elemen muncul dari pola dither menjadi solid. Headline muncul per kata. Durasi 300–600ms, sekali jalan.
- Konten yang lewat di bawah header memudar lewat gradasi titik, bukan blur.
- Ticker halftone pelan berisi pesan kepercayaan, misalnya "Dana ditahan sampai kamu setuju".
- Hover: chip dan tombol berganti hitam ⇄ putih, panah bergeser 4px. Kartu jasa mendapat bayangan blok tegas yang bergeser (bukan blur).
- Scrollbar kustom tipis dengan tanda tick (desktop saja). Transisi antarhalaman maksimal 300ms (View Transitions).
- Halaman transaksi (bayar, setujui, tarik saldo, admin) pakai animasi minimal.
- Library yang boleh: `lenis`, `motion`. Tanpa WebGL. Bundle tetap kecil.

## Halaman

- **Landing `/`:**
  - Hero dengan kolom cari jasa berprefiks, lalu ticker.
  - "Cara kerja" 4 langkah dengan angka halftone: Pesan → Bayar (dana ditahan) → Karya dikirim → Setujui & dana cair.
  - Grid chip kategori, bagian untuk artist, keamanan pembayaran, FAQ, dan CTA.
- **`/jasa`:** filter kategori berupa chip. Kartu jasa siku dengan thumbnail, nama artist, harga mono, estimasi hari, dan jumlah revisi.
- **`/jasa/:id`:** rincian harga bergaya struk mono, form brief, tombol pesan.
- **`/pesanan` dan `/pesanan/:id`:** timeline status dari kotak-kotak, riwayat bergaya log, dan satu blok "langkah berikutnya" yang jelas untuk peran yang sedang login.
- **`/studio` (artist):** tiga kartu saldo (ditahan / bisa ditarik / sudah ditransfer) dengan angka mono besar, kelola jasa, tarik saldo, riwayat.
- **`/admin`:** padat dan mudah dipindai. Ringkasan angka dan tabel mono.
- **`/masuk`, `/daftar`, `/bayar-simulasi/:invoice`, 404:** konsisten dengan gaya yang sama.

## Cara kerja & selesai

1. Tunjukkan rencana singkat dulu: token, komponen, urutan halaman. Lalu kerjakan bertahap: token & komponen dasar → landing → halaman aplikasi → audit.
2. Simpan token di `@theme` pada `web/src/index.css`. Komponen yang dipakai ulang (Chip, Button, Eyebrow, Halftone, StatusTrack, Receipt, Reveal) taruh di `web/src/components/`.
3. Wajib mobile-first (360px), kontras WCAG AA, fokus keyboard terlihat, label di setiap input.
4. Di akhir, jalankan `npm run lint` dan `npm run build` sampai bersih. Jalankan audit `web-design-guidelines`. Lalu tulis daftar file yang diubah dan library yang ditambahkan.
