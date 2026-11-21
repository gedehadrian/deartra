// Penerima HTTP Notification dari DOKU (publik, tanpa JWT).
// 1) Signature valid  -> percaya isi notifikasi.
// 2) Signature tidak valid -> konfirmasi langsung ke DOKU lewat Check Status API.
import { admin, applyDokuResult, json, logPaymentEvent } from '../_shared/core.ts'
import { checkStatus, config, verifyNotification } from '../_shared/doku.ts'

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const raw = await req.text()
  let body: any = null
  try { body = JSON.parse(raw) } catch { /* biarkan null */ }

  const valid = config.mode === 'mock' ? false : await verifyNotification(req.headers, raw)
  const invoice: string | undefined = body?.order?.invoice_number
  await logPaymentEvent({
    invoice_number: invoice ?? null,
    source: 'notification',
    signature_valid: valid,
    headers: Object.fromEntries(
      ['client-id', 'request-id', 'request-timestamp'].map((h) => [h, req.headers.get(h)]),
    ),
    body,
  })

  if (!invoice || config.mode === 'mock') return json({ ok: true })

  const { data: payment } = await admin
    .from('payments').select('id, amount, invoice_number, status').eq('invoice_number', invoice).maybeSingle()
  if (!payment) return json({ ok: true, note: 'invoice tidak dikenal' })

  try {
    if (valid) {
      await applyDokuResult(payment, body)
    } else {
      const res = await checkStatus(invoice)
      await logPaymentEvent({ invoice_number: invoice, source: 'check_status', body: res.data })
      if (res.ok) await applyDokuResult(payment, res.data)
    }
  } catch (err) {
    console.error('Gagal memproses notifikasi', err)
  }
  return json({ ok: true })
})
