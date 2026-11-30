// Semua teks landing page dikumpulkan di sini supaya gampang diedit.

export const navLinks = [
  { href: '#cara-kerja', label: 'Cara Kerja' },
  { href: '#keamanan', label: 'Keamanan Dana' },
  { href: '#untuk-artist', label: 'Untuk Artist' },
  { href: '#faq', label: 'FAQ' },
]

export const heroPerks = [
  'Virtual Account · QRIS segera hadir',
  'Harga dalam Rupiah',
  'Tanpa biaya tambahan untuk klien',
]

// Tautan footer di semua halaman: katalog dan kebijakan wajib mudah ditemukan (syarat verifikasi DOKU).
export const footerLinks = [
  { to: '/jasa', label: 'Katalog Jasa' },
  { to: '/syarat', label: 'Syarat & Ketentuan' },
  { to: '/privasi', label: 'Kebijakan Privasi' },
  { to: '/pengembalian-dana', label: 'Kebijakan Pengembalian Dana' },
  { to: '/kontak', label: 'Hubungi Kami' },
]

export const orderSteps = [
  { title: 'Pembayaran diterima', note: 'Dana ditahan aman', state: 'done' },
  { title: 'Sketsa disetujui', note: 'Revisi 1 dari 2 terpakai', state: 'done' },
  { title: 'File final dikirim', note: 'Menunggu persetujuanmu', state: 'current' },
  {
    title: 'Selesai',
    note: 'File resolusi penuh terbuka, dana diteruskan ke artist',
    state: 'pending',
  },
]

export const categories = [
  'Ilustrasi Karakter',
  'Avatar & Foto Profil',
  'Chibi',
  'Background & Scenery',
  'Emote & Stiker',
  'Reference Sheet Karakter',
]

export const howItWorks = [
  {
    title: 'Pilih artist & kirim brief',
    body: 'Lihat portofolio, pilih gaya yang kamu suka, lalu ceritakan ide dan referensimu.',
  },
  {
    title: 'Bayar dengan aman',
    body: 'Artist mengirim penawaran harga dan tenggat. Setelah kamu setuju, bayar di platform dan dananya ditahan.',
  },
  {
    title: 'Pantau prosesnya',
    body: 'Review sketsa, minta revisi sesuai ketentuan layanan, sampai file final dikirim.',
  },
  {
    title: 'Setujui, artist dibayar',
    body: 'Begitu kamu setuju, file resolusi penuh terbuka dan dana diteruskan ke artist.',
  },
]

export const securityPoints = [
  {
    icon: 'shield',
    title: 'Ditahan sampai kamu setuju',
    body: 'Dana baru diteruskan setelah kamu menyetujui hasil akhir.',
  },
  {
    icon: 'refund',
    title: 'Refund penuh',
    body: 'Kalau artist tidak mengirim karya sampai 2 hari setelah tenggat, dana kembali utuh.',
  },
  {
    icon: 'clock',
    title: 'Artist tidak digantung',
    body: 'Kalau klien tidak menanggapi 3 hari setelah file final dikirim, artist bisa meminta peninjauan dan DeArtra yang memutuskan.',
  },
  {
    icon: 'chat',
    title: 'Mediasi sengketa',
    body: 'Ada ketidaksepakatan? Tim DeArtra meninjau bukti dari kedua pihak dan memutuskan dengan adil.',
  },
]

export const artistPerks = [
  {
    strong: 'Bersih 90% dari harga commission.',
    rest: 'Komisi DeArtra 10%, sudah termasuk biaya payment gateway.',
  },
  { strong: 'Saldo bisa ditarik', rest: 'begitu klien menyetujui hasil akhir.' },
  { strong: 'Tarik ke rekening bank atau e-wallet', rest: 'atas namamu sendiri.' },
  {
    strong: 'Tidak perlu mengejar DP lewat DM.',
    rest: 'Klien sudah membayar penuh sebelum kamu mulai.',
  },
]

export const PLATFORM_FEE_PERCENT = 10
export const EXAMPLE_PRICE = 150000

export const policies = [
  {
    title: 'Tanpa konten dewasa',
    body: 'DeArtra tidak menerima commission bermuatan dewasa atau pornografi. Jasa dan karya yang melanggar bisa dilaporkan dan diturunkan paling lambat 1 × 24 jam.',
  },
  {
    title: 'Lisensi yang jelas',
    body: 'Karya final boleh dipakai untuk keperluan pribadi. Pemakaian komersial hanya bila disebut di jasa.',
  },
  {
    title: 'Karya artist dihormati',
    body: 'Hak cipta tetap milik artist, kecuali disepakati lain di dalam pesanan.',
  },
]

export const faqs = [
  {
    q: 'Bagaimana cara memesan?',
    a: 'Daftar akun, pilih jasa di katalog, tulis brief, lalu bayar. Artist mulai mengerjakan setelah pembayaran terkonfirmasi.',
  },
  {
    q: 'Metode pembayaran apa saja yang tersedia?',
    a: 'Saat ini Virtual Account, yang bisa dibayar lewat transfer dari bank mana pun. QRIS dan e-wallet segera hadir.',
  },
  {
    q: 'Apakah klien dikenai biaya tambahan?',
    a: 'Tidak. Kamu membayar sesuai harga yang disepakati dengan artist.',
  },
  {
    q: 'Bagaimana kalau hasilnya tidak sesuai brief?',
    a: 'Kamu bisa minta revisi sesuai batas di setiap layanan. Kalau tetap tidak menemukan titik temu, ajukan sengketa dan tim DeArtra akan memediasi.',
  },
  {
    q: 'Kapan artist menerima pembayaran?',
    a: 'Saldo artist bisa ditarik setelah klien menyetujui hasil akhir, ke rekening bank atau e-wallet atas nama artist sendiri. Penarikan diproses admin.',
  },
]

export const formatRupiah = (n) => 'Rp' + n.toLocaleString('id-ID')
