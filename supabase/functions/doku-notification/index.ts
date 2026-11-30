// Penerima HTTP Notification dari DOKU (publik, tanpa JWT).
// 1) Tanda tangan valid, Request-Timestamp segar, dan Request-Id belum pernah dipakai -> percaya isi notifikasi.
// 2) Selain itu (tanda tangan salah, kedaluwarsa, atau replay) -> isi notifikasi diabaikan; bila pembayaran
//    masih pending, status dikonfirmasi langsung ke DOKU lewat Check Status API.
// Isi notifikasi disamarkan (email, nama, nomor HP) sebelum disimpan ke payment_events.
import { admin, applyDokuResult, json, logPaymentEvent } from '../_shared/core.ts'
import { checkStatus, config, verifyNotification } from '../_shared/doku.ts'
import { isFreshTimestamp } from '../_shared/privacy.ts'

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const raw = await req.text()
  let body: any = null
  try { body = JSON.parse(raw) } catch { /* biarkan null */ }

  const valid = config.mode === 'mock' ? false : await verifyNotification(req.headers, raw)
  const requestId = req.headers.get('request-id')
  const timestamp = req.headers.get('request-timestamp')
  const fresh = isFreshTimestamp(timestamp)
  const invoice: string | undefined = body?.order?.invoice_number
  const headers = {
    'client-id': req.headers.get('client-id'),
    'request-id': requestId,
    'request-timestamp': timestamp,
    fresh,
  }

  // Request-Id unik untuk notifikasi bertanda tangan valid (indeks unik di database).
  const logError = await logPaymentEvent({
    invoice_number: invoice ?? null,
    source: 'notification',
    signature_valid: valid,
    request_id: valid ? requestId : null,
    headers,
    body,
  })
  const replay = logError?.code === '23505'
  if (replay) {
    await logPaymentEvent({ invoice_number: invoice ?? null, source: 'notification_replay', signature_valid: valid, headers })
  }

  if (!invoice || config.mode === 'mock') return json({ ok: true })

  const { data: payment } = await admin
    .from('payments').select('id, amount, invoice_number, status').eq('invoice_number', invoice).maybeSingle()
  if (!payment) return json({ ok: true, note: 'invoice tidak dikenal' })

  try {
    if (valid && fresh && !replay) {
      await applyDokuResult(payment, body)
    } else if (payment.status === 'pending') {
      const res = await checkStatus(invoice)
      await logPaymentEvent({ invoice_number: invoice, source: 'check_status', body: res.data })
      if (res.ok) await applyDokuResult(payment, res.data)
    }
  } catch (err) {
    console.error('Gagal memproses notifikasi', invoice, err instanceof Error ? err.message : 'unknown')
  }
  return json({ ok: true })
})
