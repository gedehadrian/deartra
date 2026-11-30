// Konstanta bisnis & label status. UI boleh membaca, tapi nominal uang SELALU dihitung server.
export { categories as CATEGORIES } from '../data/content.js'

export const PLATFORM_FEE_PERCENT = 10
export const MIN_WITHDRAWAL = 10000
export const MIN_SERVICE_PRICE = 10000

// tone: amber | blue | violet | green | red | gray (dipakai komponen Badge)
export const ORDER_STATUS = {
  awaiting_payment: { label: 'Menunggu pembayaran', tone: 'amber' },
  in_progress: { label: 'Sedang dikerjakan', tone: 'blue' },
  delivered: { label: 'Menunggu persetujuan', tone: 'violet' },
  revision_requested: { label: 'Revisi diminta', tone: 'amber' },
  completed: { label: 'Selesai', tone: 'green' },
  cancelled: { label: 'Dibatalkan', tone: 'gray' },
  refunded: { label: 'Dana dikembalikan', tone: 'gray' },
}

export const PAYMENT_STATUS = {
  pending: { label: 'Belum dibayar', tone: 'amber' },
  paid_held: { label: 'Dibayar, dana ditahan', tone: 'blue' },
  released: { label: 'Dana diteruskan', tone: 'green' },
  failed: { label: 'Gagal', tone: 'red' },
  expired: { label: 'Kedaluwarsa', tone: 'gray' },
  refunded: { label: 'Dikembalikan', tone: 'gray' },
}

export const WITHDRAWAL_STATUS = {
  requested: { label: 'Diproses', tone: 'amber' },
  paid: { label: 'Sudah ditransfer', tone: 'green' },
  rejected: { label: 'Ditolak', tone: 'red' },
}

export const ORDER_EVENT_LABEL = {
  created: 'Order dibuat',
  paid: 'Pembayaran diterima',
  delivered: 'Karya dikirim',
  revision_requested: 'Revisi diminta',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
}

// Versi dokumen hukum. Naikkan saat isi Kebijakan Privasi atau S&K berubah;
// versi yang disetujui pengguna dicatat di tabel user_consents.
export const LEGAL_VERSION = '2026-11-30'

export const CONTACT = {
  support: 'bantuan@deartra.id',
  privacy: 'privasi@deartra.id',
  security: 'keamanan@deartra.id',
  // Kosong = tidak ditampilkan di footer dan halaman Hubungi Kami.
  phone: '0896-7016-0526',
  whatsapp: 'https://wa.me/6289670160526',
  // Alamat kantor sesuai NIB 2711260045501.
  address: 'Dsn. Muhajirin, Desa Bukit Damai, Kec. Maluk, Kab. Sumbawa Barat, Nusa Tenggara Barat 84459',
}

export const COMPANY = {
  name: 'PT Perorangan Deartra Loka Karya',
  nib: '2711260045501',
  // Tanda Daftar PSE Lingkup Privat, terbit 30 November 2026.
  pse: '031537.01/DJAI.PSE/11/2026',
}

export const COMPLAINT_CATEGORY = {
  transaksi: 'Masalah pesanan atau pembayaran',
  konten: 'Laporkan jasa atau konten',
  data_pribadi: 'Data pribadi (akses, perbaikan, hapus akun)',
  keamanan: 'Celah keamanan',
  lainnya: 'Lainnya',
}

export const COMPLAINT_STATUS = {
  baru: { label: 'Baru', tone: 'amber' },
  diproses: { label: 'Diproses', tone: 'blue' },
  selesai: { label: 'Selesai', tone: 'green' },
}

export const KYC_STATUS = {
  not_started: { label: 'Belum verifikasi', tone: 'gray' },
  in_progress: { label: 'Sedang berjalan', tone: 'blue' },
  in_review: { label: 'Ditinjau', tone: 'amber' },
  approved: { label: 'Terverifikasi', tone: 'green' },
  declined: { label: 'Ditolak', tone: 'red' },
  expired: { label: 'Kedaluwarsa', tone: 'gray' },
}
