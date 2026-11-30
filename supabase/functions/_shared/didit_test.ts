import { ok as assert, strictEqual as assertEquals } from 'node:assert/strict'
import { createHmac } from 'node:crypto'

Deno.env.set('DIDIT_WEBHOOK_SECRET', 'whsec_test')
const d = await import('./didit.ts')

const body = '{"vendor_data":"u1","status":"Approved","session_id":"s1","webhook_type":"status.updated"}'
const canonical = JSON.stringify({ session_id: 's1', status: 'Approved', vendor_data: 'u1', webhook_type: 'status.updated' })
const now = Date.parse('2026-11-30T03:00:00Z')
const ts = String(Math.floor(now / 1000))
const sig = (m: string) => createHmac('sha256', 'whsec_test').update(m).digest('hex')

Deno.test('webhook Didit: X-Signature body mentah diterima', async () => {
  assert(await d.verifyDiditWebhook(new Headers({ 'x-signature': sig(body), 'x-timestamp': ts }), body, now))
})

Deno.test('webhook Didit: X-Signature-V2 JSON kanonik diterima', async () => {
  assert(await d.verifyDiditWebhook(new Headers({ 'x-signature-v2': sig(canonical), 'x-timestamp': ts }), body, now))
})

Deno.test('webhook Didit: body diubah, secret salah, atau timestamp lama ditolak', async () => {
  const tampered = body.replace('Approved', 'Declined')
  assert(!(await d.verifyDiditWebhook(new Headers({ 'x-signature': sig(body), 'x-timestamp': ts }), tampered, now)))
  const wrong = createHmac('sha256', 'whsec_lain').update(body).digest('hex')
  assert(!(await d.verifyDiditWebhook(new Headers({ 'x-signature': wrong, 'x-timestamp': ts }), body, now)))
  const old = String(Math.floor(now / 1000) - 301)
  assert(!(await d.verifyDiditWebhook(new Headers({ 'x-signature': sig(body), 'x-timestamp': old }), body, now)))
  assert(!(await d.verifyDiditWebhook(new Headers({ 'x-timestamp': ts }), body, now)))
})

Deno.test('status Didit dipetakan persis', () => {
  assertEquals(d.mapDiditStatus('Approved'), 'approved')
  assertEquals(d.mapDiditStatus('Declined'), 'declined')
  assertEquals(d.mapDiditStatus('In Review'), 'in_review')
  assertEquals(d.mapDiditStatus('Kyc Expired'), 'expired')
  assertEquals(d.mapDiditStatus('approved'), 'in_progress')
})

Deno.test('hanya nama yang diambil dari keputusan', () => {
  assertEquals(d.verifiedNameFrom({ id_verifications: [{ first_name: 'Gede', last_name: ' Hadrian ', document_number: '3171' }] }), 'Gede Hadrian')
  assertEquals(d.verifiedNameFrom({}), null)
})
