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
