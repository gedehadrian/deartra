// Klien DOKU (non-SNAP) untuk Checkout, Virtual Account langsung, Check Status, dan Release settlement.
// Mode diatur lewat secret PAYMENT_MODE: "mock" | "sandbox" | "production".
// Pindah ke transaksi asli = ganti PAYMENT_MODE, DOKU_CLIENT_ID, DOKU_SECRET_KEY. Kode tidak berubah.

export type PaymentMode = 'mock' | 'sandbox' | 'production'

const env = (key: string, fallback = '') => Deno.env.get(key) ?? fallback

// Opsional: isi DOKU_VA_CHANNEL (mis. "bri") untuk memakai API Virtual Account langsung
// alih-alih DOKU Checkout. Kosong = Checkout seperti biasa.
const vaChannel = /^[a-z]+$/.test(env('DOKU_VA_CHANNEL').trim().toLowerCase())
  ? env('DOKU_VA_CHANNEL').trim().toLowerCase()
  : ''

export const config = {
  mode: (['mock', 'sandbox', 'production'].includes(env('PAYMENT_MODE'))
    ? env('PAYMENT_MODE')
    : 'mock') as PaymentMode,
  clientId: env('DOKU_CLIENT_ID'),
  secretKey: env('DOKU_SECRET_KEY'),
  vaChannel,
  // Hold settlement adalah fitur Checkout; jalur VA langsung tidak memakainya.
  holdSettlement: env('DOKU_HOLD_SETTLEMENT', 'true') !== 'false' && !vaChannel,
  appUrl: env('APP_URL', 'http://localhost:5173').replace(/\/$/, ''),
  notificationUrl: env(
    'DOKU_NOTIFICATION_URL',
    `${env('SUPABASE_URL')}/functions/v1/doku-notification`,
  ),
  // Path yang DOKU pakai sebagai Request-Target saat menandatangani notifikasi.
  notificationTarget: env('DOKU_NOTIFICATION_TARGET', '/functions/v1/doku-notification'),
  paymentDueMinutes: Number(env('DOKU_PAYMENT_DUE_MINUTES', '60')),
}

export const baseUrl = () =>
  config.mode === 'production' ? 'https://api.doku.com' : 'https://api-sandbox.doku.com'

const enc = new TextEncoder()

function toBase64(buf: ArrayBuffer): string {
  let s = ''
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b)
  return btoa(s)
}

async function sha256Base64(text: string) {
  return toBase64(await crypto.subtle.digest('SHA-256', enc.encode(text)))
}

async function hmacBase64(secret: string, message: string) {
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  )
  return toBase64(await crypto.subtle.sign('HMAC', key, enc.encode(message)))
}

export function timestampNow() {
  return new Date().toISOString().slice(0, 19) + 'Z'
}

export async function buildSignature(opts: {
  clientId: string
  requestId: string
  timestamp: string
  target: string
  body?: string
}) {
  let component =
    `Client-Id:${opts.clientId}\n` +
    `Request-Id:${opts.requestId}\n` +
    `Request-Timestamp:${opts.timestamp}\n` +
    `Request-Target:${opts.target}`
  if (opts.body !== undefined) component += `\nDigest:${await sha256Base64(opts.body)}`
  return 'HMACSHA256=' + (await hmacBase64(config.secretKey, component))
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export async function verifyNotification(headers: Headers, rawBody: string) {
  const signature = headers.get('signature') ?? ''
  const clientId = headers.get('client-id') ?? ''
  const requestId = headers.get('request-id') ?? ''
  const timestamp = headers.get('request-timestamp') ?? ''
  if (!signature || !config.secretKey || clientId !== config.clientId) return false
  const expected = await buildSignature({
    clientId, requestId, timestamp, target: config.notificationTarget, body: rawBody,
  })
  return safeEqual(expected, signature)
}

export async function dokuRequest(method: 'GET' | 'POST', path: string, payload?: unknown) {
  if (!config.clientId || !config.secretKey) {
    throw new Error('DOKU_CLIENT_ID / DOKU_SECRET_KEY belum diisi')
  }
  const requestId = crypto.randomUUID()
  const timestamp = timestampNow()
  const body = payload === undefined ? undefined : JSON.stringify(payload)
  const signature = await buildSignature({
    clientId: config.clientId, requestId, timestamp, target: path, body,
  })
  const res = await fetch(baseUrl() + path, {
    method,
    headers: {
      'Client-Id': config.clientId,
      'Request-Id': requestId,
      'Request-Timestamp': timestamp,
      Signature: signature,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body,
  })
  const text = await res.text()
  let data: any = null
  try { data = JSON.parse(text) } catch { data = { raw: text } }
  return { ok: res.ok, status: res.status, data, requestId }
}

export function createCheckout(input: {
  invoiceNumber: string
  amount: number
  itemName: string
  callbackUrl: string
  customer: { id: string; name: string; email?: string }
}) {
  const additional_info: Record<string, unknown> = {
    override_notification_url: config.notificationUrl,
  }
  if (config.holdSettlement) additional_info.hold_settlement = true

  return dokuRequest('POST', '/checkout/v1/payment', {
    order: {
      amount: input.amount,
      invoice_number: input.invoiceNumber,
      currency: 'IDR',
      callback_url: input.callbackUrl,
      callback_url_result: input.callbackUrl,
      auto_redirect: true,
      line_items: [{ name: input.itemName.slice(0, 50), price: input.amount, quantity: 1 }],
    },
    payment: { payment_due_date: config.paymentDueMinutes },
    customer: {
      id: input.customer.id.replace(/-/g, '').slice(0, 50),
      name: input.customer.name.slice(0, 50),
      ...(input.customer.email ? { email: input.customer.email } : {}),
    },
    additional_info,
  })
}

// DOKU Direct API: buat nomor VA (DOKU Generated). Balasan membawa
// virtual_account_info.how_to_pay_page, halaman DOKU yang menampilkan nomor VA.
export function createVirtualAccount(input: {
  invoiceNumber: string
  amount: number
  itemName: string
  customer: { name: string; email?: string }
}) {
  return dokuRequest('POST', `/${config.vaChannel}-virtual-account/v2/payment-code`, {
    order: { invoice_number: input.invoiceNumber, amount: input.amount },
    virtual_account_info: {
      billing_type: 'FIX_BILL',
      expired_time: config.paymentDueMinutes,
      reusable_status: false,
      info1: 'DeArtra',
      info2: input.itemName.slice(0, 20),
    },
    customer: {
      name: input.customer.name.slice(0, 20),
      ...(input.customer.email ? { email: input.customer.email.slice(0, 128) } : {}),
    },
  })
}

export function checkStatus(invoiceNumber: string) {
  return dokuRequest('GET', `/orders/v1/status/${encodeURIComponent(invoiceNumber)}`)
}

export function releaseSettlement(input: {
  invoiceNumber: string
  amount: number
  originalRequestId: string
}) {
  return dokuRequest('POST', '/finance/v1/release', {
    order: { invoice_number: input.invoiceNumber, amount: input.amount, currency: 'IDR' },
    transaction: { original_request_id: input.originalRequestId },
  })
}

// "20261120193015" (UTC+7) -> Date
export function parseDokuDate(value?: string) {
  if (!value || !/^\d{14}$/.test(value)) return null
  const iso = `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}T` +
    `${value.slice(8, 10)}:${value.slice(10, 12)}:${value.slice(12, 14)}+07:00`
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}
