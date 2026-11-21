// Order & alur pengerjaan. Semua perubahan status lewat Edge Function (invoke),
// browser hanya membaca tabel (dibatasi RLS).
import { db, unwrap, invoke, ApiError } from './client.js'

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

/** Artist: unggah file ke Storage lalu tandai order "delivered". */
export async function deliverWork(orderId, file, note = '') {
  if (!file) throw new ApiError('Pilih file karya dulu.')
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const path = `${orderId}/${Date.now()}-${safeName}`
  const { error } = await db().storage.from('deliverables').upload(path, file, { upsert: false })
  if (error) throw new ApiError(error.message)
  return invoke('deliver', { order_id: orderId, file_path: path, note })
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
