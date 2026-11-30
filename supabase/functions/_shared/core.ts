// Utilitas bersama: klien Supabase (service role), CORS, auth, dan logika status pembayaran.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { maskDeep, readJwtClaims } from './privacy.ts'

export const PLATFORM_FEE_PERCENT = 10

export const admin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false } },
)

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export async function requireUser(req: Request) {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token) throw new HttpError(401, 'Silakan masuk dulu.')
  const { data, error } = await admin.auth.getUser(token)
  if (error || !data.user) throw new HttpError(401, 'Sesi tidak valid, silakan masuk lagi.')
  const { data: profile } = await admin
    .from('profiles').select('id, role, display_name').eq('id', data.user.id).single()
  if (!profile) throw new HttpError(403, 'Profil tidak ditemukan.')
  // Token sudah diverifikasi getUser di atas, jadi klaim aal-nya bisa dipercaya.
  const aal = readJwtClaims(token).aal === 'aal2' ? 'aal2' : 'aal1'
  const mfaEnrolled = (data.user.factors ?? []).some((f) => f.status === 'verified')
  // Pengguna yang sudah mengaktifkan autentikator wajib menyelesaikan langkah kedua dulu.
  if (mfaEnrolled && aal !== 'aal2') throw new HttpError(403, 'Masukkan kode autentikator dulu.')
  return { user: data.user, profile, aal, isAdmin: profile.role === 'admin' && aal === 'aal2' }
}

export function requireAal2(ctx: { aal: string }, message: string) {
  if (ctx.aal !== 'aal2') throw new HttpError(403, message)
}

export async function logOrderEvent(orderId: string, actorId: string | null, type: string, note?: string) {
  await admin.from('order_events').insert({ order_id: orderId, actor_id: actorId, type, note })
}

// Semua log pembayaran disamarkan dulu: email, nomor HP, NIK, rekening, dan nama pelanggan.
export async function logPaymentEvent(row: {
  invoice_number?: string | null
  source: string
  signature_valid?: boolean | null
  request_id?: string | null
  headers?: unknown
  body?: unknown
}) {
  const { error } = await admin.from('payment_events').insert({ ...row, body: maskDeep(row.body ?? null) })
  return error
}

// Tandai pembayaran lunas (dana ditahan). Aman dipanggil berkali-kali (idempoten).
export async function markPaid(paymentId: string, info: { originalRequestId?: string; channel?: string }) {
  const { data: payment } = await admin
    .from('payments')
    .update({
      status: 'paid_held',
      paid_at: new Date().toISOString(),
      original_request_id: info.originalRequestId ?? null,
      channel: info.channel ?? null,
    })
    .eq('id', paymentId)
    .in('status', ['pending', 'expired', 'failed'])
    .select('id, order_id')
    .maybeSingle()
  if (!payment) return false // sudah diproses sebelumnya

  const { data: order } = await admin
    .from('orders').select('id, artist_id, artist_amount, delivery_days, status')
    .eq('id', payment.order_id).single()
  if (!order) return false

  if (order.status === 'awaiting_payment' || order.status === 'cancelled') {
    const due = new Date(Date.now() + order.delivery_days * 86400000).toISOString()
    await admin.from('orders').update({ status: 'in_progress', due_at: due }).eq('id', order.id)
  }
  // Satu pendapatan per order (dijaga unique index); duplikat diabaikan.
  const { error: ledgerError } = await admin.from('ledger_entries').insert({
    artist_id: order.artist_id, order_id: order.id, type: 'order_earning', amount: order.artist_amount, status: 'pending',
  })
  if (ledgerError && ledgerError.code !== '23505') console.error('Gagal mencatat ledger', ledgerError)
  await logOrderEvent(order.id, null, 'paid', info.channel ? `Dibayar via ${info.channel}` : 'Pembayaran diterima')
  return true
}

export async function markUnpaid(paymentId: string, status: 'failed' | 'expired') {
  await admin.from('payments').update({ status }).eq('id', paymentId).eq('status', 'pending')
}

// Terapkan hasil dari notifikasi / check status DOKU ke pembayaran kita.
export async function applyDokuResult(
  payment: { id: string; amount: number },
  body: any,
) {
  const status = body?.transaction?.status
  const amount = Math.round(Number(body?.order?.amount ?? 0))
  if (status === 'SUCCESS') {
    if (amount !== payment.amount) {
      console.error('Nominal tidak cocok', { payment: payment.id, expected: payment.amount, got: amount })
      return 'amount_mismatch'
    }
    await markPaid(payment.id, {
      originalRequestId: body?.transaction?.original_request_id,
      channel: body?.channel?.id ?? body?.service?.id,
    })
    return 'paid'
  }
  if (status === 'EXPIRED') { await markUnpaid(payment.id, 'expired'); return 'expired' }
  if (status === 'FAILED') { await markUnpaid(payment.id, 'failed'); return 'failed' }
  return 'pending'
}
