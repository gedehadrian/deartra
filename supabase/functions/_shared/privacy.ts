// Penyamaran data pribadi sebelum disimpan ke log (UU 27/2022 Pasal 35-36: minimisasi dan kerahasiaan).
// Aturannya sama dengan deartra_offline/privacy.py supaya hasil uji offline berlaku di produksi.

const EMAIL = /\b([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*@([A-Za-z0-9])[A-Za-z0-9.-]*\.([A-Za-z]{2,})\b/g
const NIK = /\b(\d{4})\d{8}(\d{4})\b/g
const PHONE = /(?<!\d)(\+?62|0)(8\d)[\d\s.-]{6,12}(\d{2})(?!\d)/g
const LONG_DIGITS = /(?<!\d)(\d{2})\d{4,10}(\d{2})(?!\d)/g

export function maskPii(text: string): string {
  if (!text) return text
  return text
    .replace(EMAIL, (_m, a, b, tld) => `${a}***@${b}***.${tld}`)
    .replace(NIK, (_m, a, b) => `${a}********${b}`)
    .replace(PHONE, (_m, a, b, c) => `${a}${b}******${c}`)
    .replace(LONG_DIGITS, (_m, a, b) => `${a}******${b}`)
}

/** "Gede Hadrian" -> "G*** H***". */
export function maskName(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => `${w[0]}***`)
    .join(' ')
}

// Kunci yang isinya bukan data pribadi dan perlu utuh untuk rekonsiliasi (tanggal, nomor invoice, id).
const KEEP = /(date|time|_at$|request_id|invoice|^id$|amount|status|channel|acquirer|bank_code)/i
const NAME_KEY = /^(name|customer_name|account_name|holder_name)$/i

/** Salin objek dengan semua string disamarkan. Nama di dalam objek "customer"/rekening disingkat. */
export function maskDeep(value: unknown, key = '', inCustomer = false): unknown {
  if (value == null) return value
  if (typeof value === 'string') {
    if (NAME_KEY.test(key) && (inCustomer || /account|holder/i.test(key))) return maskName(value)
    return KEEP.test(key) ? value : maskPii(value)
  }
  if (Array.isArray(value)) return value.map((v) => maskDeep(v, key, inCustomer))
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = maskDeep(v, k, inCustomer || /customer|payer|account/i.test(k))
    }
    return out
  }
  return value
}

/** Request-Timestamp DOKU (ISO8601 UTC) masih dalam jendela waktu yang wajar. */
export function isFreshTimestamp(ts: string | null, maxSkewMs = 15 * 60 * 1000, now = Date.now()): boolean {
  if (!ts) return false
  const t = Date.parse(ts)
  if (Number.isNaN(t)) return false
  return Math.abs(now - t) <= maxSkewMs
}

/** Baca klaim JWT yang SUDAH diverifikasi oleh auth.getUser (tidak memverifikasi tanda tangan). */
export function readJwtClaims(token: string): Record<string, unknown> {
  try {
    const part = token.split('.')[1] ?? ''
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=')
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))))
  } catch {
    return {}
  }
}
