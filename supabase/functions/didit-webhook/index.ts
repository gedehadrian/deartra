// Penerima webhook Didit (publik, tanpa JWT) untuk hasil verifikasi identitas artist.
// Tanda tangan dan timestamp diverifikasi dulu. Sesi harus cocok dengan sesi yang dibuat DeArtra untuk artist itu.
// Yang disimpan hanya status dan nama sesuai dokumen; foto KTP, selfie, NIK, dan tanggal lahir tidak disimpan.
import { admin, json } from '../_shared/core.ts'
import { applyKycResult, verifyDiditWebhook } from '../_shared/didit.ts'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  const raw = await req.text()
  // Didit menandai tujuan untuk disambung ulang bila menerima 401/403/404/410, jadi tanda tangan salah = 400.
  if (!(await verifyDiditWebhook(req.headers, raw))) return json({ error: 'invalid signature' }, 400)

  let body: any
  try { body = JSON.parse(raw) } catch { return json({ error: 'invalid json' }, 400) }
  if (body?.webhook_type !== 'status.updated') return json({ ok: true, ignored: body?.webhook_type ?? null })

  const artistId = String(body.vendor_data ?? '')
  const sessionId = String(body.session_id ?? '')
  if (!UUID.test(artistId) || !sessionId) return json({ ok: true, ignored: 'vendor_data' })

  const status = await applyKycResult(admin, artistId, sessionId, body.status, body.decision)
  return json({ ok: true, status })
})
