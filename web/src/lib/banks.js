// Bank dan e-wallet tujuan penarikan. Kode harus sama dengan supabase/functions/_shared/banks.ts.
export const BANKS = [
  { code: 'bca', name: 'BCA' },
  { code: 'bri', name: 'BRI' },
  { code: 'bni', name: 'BNI' },
  { code: 'mandiri', name: 'Mandiri' },
  { code: 'bsi', name: 'BSI' },
  { code: 'cimb', name: 'CIMB Niaga' },
  { code: 'permata', name: 'Permata' },
  { code: 'danamon', name: 'Danamon' },
  { code: 'btn', name: 'BTN' },
  { code: 'ocbc', name: 'OCBC' },
  { code: 'panin', name: 'Panin' },
  { code: 'maybank', name: 'Maybank' },
  { code: 'mega', name: 'Bank Mega' },
  { code: 'bjb', name: 'Bank BJB' },
  { code: 'dki', name: 'Bank DKI' },
  { code: 'jago', name: 'Bank Jago' },
  { code: 'seabank', name: 'SeaBank' },
  { code: 'blu', name: 'blu by BCA Digital' },
  { code: 'jenius', name: 'Jenius (SMBC)' },
  { code: 'gopay', name: 'GoPay', wallet: true },
  { code: 'ovo', name: 'OVO', wallet: true },
  { code: 'dana', name: 'DANA', wallet: true },
  { code: 'shopeepay', name: 'ShopeePay', wallet: true },
]

export const normalizeName = (name = '') =>
  name
    .toUpperCase()
    .replace(/[^A-Z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Sama dengan namesMatch di server: persis, atau setiap kata ada di nama KTP (singkatan boleh, min. 2 kata utuh). */
export function namesMatch(accountName, kycName) {
  if (!kycName) return false
  const a = normalizeName(accountName)
  const k = normalizeName(kycName)
  if (!a || !k) return false
  if (a === k) return true
  const kycWords = k.split(' ')
  let full = 0
  for (const w of a.split(' ')) {
    if (w.length === 1) {
      if (!kycWords.some((kw) => kw.startsWith(w))) return false
    } else if (kycWords.includes(w)) full++
    else return false
  }
  return full >= 2
}

/** "1234567890" -> "•••• 7890" */
export const maskAccount = (number = '') => (number.length > 4 ? `•••• ${number.slice(-4)}` : number)
