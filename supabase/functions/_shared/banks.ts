// Daftar bank dan e-wallet tujuan penarikan, plus pencocokan nama pemilik rekening dengan nama KTP.
// Kode dipakai juga di frontend (web/src/lib/banks.js); simpan keduanya tetap sama.

export const BANKS: Record<string, string> = {
  bca: 'BCA',
  bri: 'BRI',
  bni: 'BNI',
  mandiri: 'Mandiri',
  bsi: 'BSI',
  cimb: 'CIMB Niaga',
  permata: 'Permata',
  danamon: 'Danamon',
  btn: 'BTN',
  ocbc: 'OCBC',
  panin: 'Panin',
  maybank: 'Maybank',
  mega: 'Bank Mega',
  bjb: 'Bank BJB',
  dki: 'Bank DKI',
  jago: 'Bank Jago',
  seabank: 'SeaBank',
  blu: 'blu by BCA Digital',
  jenius: 'Jenius (SMBC)',
  gopay: 'GoPay',
  ovo: 'OVO',
  dana: 'DANA',
  shopeepay: 'ShopeePay',
}

export const normalizeName = (name = '') =>
  name.toUpperCase().replace(/[^A-Z\s]/g, ' ').replace(/\s+/g, ' ').trim()

/**
 * Nama rekening dianggap cocok dengan nama KTP bila sama persis setelah dinormalkan, atau bila setiap kata
 * di nama rekening ada di nama KTP (singkatan satu huruf boleh, mis. "I GEDE HADRIAN A").
 * Minimal dua kata harus cocok supaya nama pendek seperti "GEDE" saja tidak lolos.
 */
export function namesMatch(accountName: string, kycName: string | null | undefined): boolean {
  if (!kycName) return false
  const a = normalizeName(accountName)
  const k = normalizeName(kycName)
  if (!a || !k) return false
  if (a === k) return true
  const kycWords = k.split(' ')
  const words = a.split(' ')
  let full = 0
  for (const w of words) {
    if (w.length === 1) {
      if (!kycWords.some((kw) => kw.startsWith(w))) return false
    } else if (kycWords.includes(w)) {
      full++
    } else {
      return false
    }
  }
  return full >= 2
}
