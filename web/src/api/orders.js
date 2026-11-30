// Order & alur pengerjaan. Semua perubahan status lewat Edge Function (invoke),
// browser hanya membaca tabel (dibatasi RLS).
import { db, unwrap, invoke, ApiError } from './client.js'
import { makeWatermarkedPreview, PREVIEWABLE } from '../lib/watermark.js'

const PARTIES =
  'client:profiles!orders_client_id_fkey(id, display_name), artist:profiles!orders_artist_id_fkey(id, display_name)'

export async function listMyOrders() {
  return unwrap(
    await db()
      .from('orders')
      .select(`id, code, service_title, amount, artist_amount, status, created_at, client_id, artist_id, ${PARTIES}`)
      .order('created_at', { ascending: false }),
  )
}

/** Order + pembayaran + karya + riwayat dalam satu panggilan. */
export async function getOrderDetail(orderId) {
  const [order, payments, deliverables, events] = await Promise.all([
    db().from('orders').select(`*, ${PARTIES}`).eq('id', orderId).maybeSingle(),
    db().from('payments').select('*').eq('order_id', orderId).order('created_at', { ascending: false }),
    db().from('deliverables').select('*').eq('order_id', orderId).order('created_at', { ascending: false }),
    db().from('order_events').select('*').eq('order_id', orderId).order('created_at', { ascending: true }),
  ])
  return {
    order: unwrap(order),
    payments: unwrap(payments) ?? [],
    latestPayment: (unwrap(payments) ?? [])[0] ?? null,
    deliverables: unwrap(deliverables) ?? [],
    events: unwrap(events) ?? [],
  }
}

/** Buat order baru + tagihan. Kembalikan { order_id, invoice_number, checkout_url, mode }. */
export const placeOrder = ({ serviceId, brief }) => invoke('create_payment', { service_id: serviceId, brief })

/** Buat tagihan baru untuk order yang masih menunggu pembayaran (mis. tagihan lama kedaluwarsa). */
export const retryPayment = (orderId) => invoke('create_payment', { order_id: orderId })

/** Cek status pembayaran terbaru ke server (dan ke DOKU bila perlu). */
export const checkPayment = (orderId) => invoke('check_payment', { order_id: orderId })

export const cancelOrder = (orderId) => invoke('cancel', { order_id: orderId })
export const requestRevision = (orderId, note) => invoke('request_revision', { order_id: orderId, note })
export const approveOrder = (orderId) => invoke('approve', { order_id: orderId })

const ALLOWED_TYPES = [
  ...PREVIEWABLE,
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'image/vnd.adobe.photoshop',
]
const ALLOWED_EXT = /\.(png|jpe?g|webp|gif|pdf|zip|psd)$/i

async function upload(path, body, contentType) {
  const { error } = await db().storage.from('deliverables').upload(path, body, { upsert: false, contentType })
  if (error) {
    if (/mime|type/i.test(error.message))
      throw new ApiError('Tipe file tidak didukung. Pakai PNG, JPG, WEBP, GIF, PDF, ZIP, atau PSD.')
    throw new ApiError(error.message)
  }
}

/**
 * Artist: unggah file asli + pratinjau ber-watermark, lalu tandai order "delivered".
 * Pratinjau dibuat otomatis dari file gambar; untuk PDF/ZIP/PSD artist bisa melampirkan gambar pratinjau.
 */
export async function deliverWork(order, file, note = '', previewImage = null) {
  if (!file) throw new ApiError('Pilih file karya dulu.')
  if (!ALLOWED_TYPES.includes(file.type) && !ALLOWED_EXT.test(file.name)) {
    throw new ApiError('Tipe file tidak didukung. Pakai PNG, JPG, WEBP, GIF, PDF, ZIP, atau PSD.')
  }
  const stamp = Date.now()
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const path = `${order.id}/${stamp}-${safeName}`
  const source = PREVIEWABLE.includes(file.type) ? file : previewImage
  if (source && !PREVIEWABLE.includes(source.type))
    throw new ApiError('Pratinjau harus berupa gambar PNG, JPG, WEBP, atau GIF.')

  let previewPath = null
  if (source) {
    const blob = await makeWatermarkedPreview(source, order.code)
    previewPath = `${order.id}/pratinjau/${stamp}.jpg`
    await upload(previewPath, blob, 'image/jpeg')
  }
  await upload(path, file, file.type || 'application/octet-stream')
  return invoke('deliver', { order_id: order.id, file_path: path, preview_path: previewPath, note })
}

/** URL unduh sementara (10 menit) untuk file karya. */
export async function getDeliverableUrl(filePath) {
  const { data, error } = await db().storage.from('deliverables').createSignedUrl(filePath, 600)
  if (error) throw new ApiError(error.message)
  return data.signedUrl
}

/** Arahkan browser ke halaman bayar (DOKU, atau halaman simulasi saat mode mock). */
export function goToCheckout(checkoutUrl, mode, navigate) {
  if (mode === 'mock' && navigate) navigate(new URL(checkoutUrl).pathname)
  else window.location.assign(checkoutUrl)
}
