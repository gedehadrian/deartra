// Jalankan: cd supabase/functions && deno task test
import { ok as assert, strictEqual as assertEquals } from 'node:assert/strict'
import { createHash, createHmac } from 'node:crypto'

Deno.env.set('DOKU_CLIENT_ID', 'BRN-0000-TEST')
Deno.env.set('DOKU_SECRET_KEY', 'SK-test-secret')
Deno.env.set('PAYMENT_MODE', 'sandbox')
const doku = await import('./doku.ts')

// Hitung ulang signature dengan node:crypto (implementasi independen) untuk dibandingkan.
function reference(target: string, body?: string) {
  let c = 'Client-Id:BRN-0000-TEST\nRequest-Id:req-1\nRequest-Timestamp:2026-11-20T10:00:00Z\n' +
    `Request-Target:${target}`
  if (body !== undefined) c += `\nDigest:${createHash('sha256').update(body).digest('base64')}`
  return 'HMACSHA256=' + createHmac('sha256', 'SK-test-secret').update(c).digest('base64')
}

const base = { clientId: 'BRN-0000-TEST', requestId: 'req-1', timestamp: '2026-11-20T10:00:00Z' }

Deno.test('signature POST (dengan Digest) cocok dengan referensi', async () => {
  const body = JSON.stringify({ order: { invoice_number: 'DA2611200001-1', amount: 150000 } })
  const sig = await doku.buildSignature({ ...base, target: '/checkout/v1/payment', body })
  assertEquals(sig, reference('/checkout/v1/payment', body))
})

Deno.test('signature GET (tanpa Digest) cocok dengan referensi', async () => {
  const sig = await doku.buildSignature({ ...base, target: '/orders/v1/status/DA1' })
  assertEquals(sig, reference('/orders/v1/status/DA1'))
})

Deno.test('verifyNotification menerima signature benar dan menolak body yang diubah', async () => {
  const body = JSON.stringify({ order: { invoice_number: 'DA1', amount: 150000 }, transaction: { status: 'SUCCESS' } })
  const headers = new Headers({
    'client-id': base.clientId,
    'request-id': base.requestId,
    'request-timestamp': base.timestamp,
    signature: reference('/functions/v1/doku-notification', body),
  })
  assert(await doku.verifyNotification(headers, body))
  assert(!(await doku.verifyNotification(headers, body.replace('150000', '1'))))
})

Deno.test('parseDokuDate membaca format yyyyMMddHHmmss (WIB)', () => {
  assertEquals(doku.parseDokuDate('20261120170000')?.toISOString(), '2026-11-20T10:00:00.000Z')
  assertEquals(doku.parseDokuDate('bukan-tanggal'), null)
})

Deno.test('mode sandbox memakai host sandbox', () => {
  assertEquals(doku.baseUrl(), 'https://api-sandbox.doku.com')
})
