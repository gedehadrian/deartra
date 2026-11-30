import { ok as assert, strictEqual as assertEquals, deepStrictEqual } from 'node:assert/strict'
import { isFreshTimestamp, maskDeep, maskPii, readJwtClaims } from './privacy.ts'

Deno.test('maskPii menyamarkan email, NIK, nomor HP, dan rekening', () => {
  const out = maskPii('hubungi nadia.art@gmail.com / 081234567890, NIK 3171012345670001, rek 1234567890')
  assert(!out.includes('nadia.art@gmail.com'))
  assert(!out.includes('081234567890'))
  assert(!out.includes('3171012345670001'))
  assert(!out.includes('1234567890'))
  assert(out.includes('n***@g***.com'))
})

Deno.test('maskDeep menyingkat nama pelanggan tetapi menjaga invoice, tanggal, dan nominal', () => {
  const out = maskDeep({
    order: { invoice_number: 'DA261129ABCD-1', amount: 10000 },
    customer: { name: 'Gede Hadrian', email: 'gede@example.com', phone: '081298765432' },
    virtual_account_info: { expired_date: '20261130093000', virtual_account_number: '8990123456789012' },
    transaction: { status: 'SUCCESS', date: '2026-11-29T09:00:00Z' },
  }) as any
  assertEquals(out.order.invoice_number, 'DA261129ABCD-1')
  assertEquals(out.order.amount, 10000)
  assertEquals(out.customer.name, 'G*** H***')
  assertEquals(out.customer.email, 'g***@e***.com')
  assert(!out.customer.phone.includes('98765'))
  assertEquals(out.virtual_account_info.expired_date, '20261130093000')
  assert(!out.virtual_account_info.virtual_account_number.includes('12345678'))
  assertEquals(out.transaction.status, 'SUCCESS')
})

Deno.test('isFreshTimestamp menolak waktu lama, masa depan jauh, dan kosong', () => {
  const now = Date.parse('2026-11-30T02:00:00Z')
  assert(isFreshTimestamp('2026-11-30T01:55:00Z', undefined, now))
  assert(!isFreshTimestamp('2026-11-30T01:30:00Z', undefined, now))
  assert(!isFreshTimestamp('2026-11-30T02:30:00Z', undefined, now))
  assert(!isFreshTimestamp(null, undefined, now))
  assert(!isFreshTimestamp('bukan-tanggal', undefined, now))
})

Deno.test('readJwtClaims membaca klaim aal dari payload base64url', () => {
  const payload = btoa(JSON.stringify({ sub: 'u1', aal: 'aal2' })).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
  assertEquals(readJwtClaims(`h.${payload}.s`).aal, 'aal2')
  deepStrictEqual(readJwtClaims('rusak'), {})
})
