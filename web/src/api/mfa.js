// Verifikasi dua langkah (TOTP, aplikasi autentikator) lewat Supabase Auth MFA.
// Aturan di server: admin hanya diakui pada sesi aal2, tarik dana wajib aal2, dan pengguna yang sudah
// mengaktifkan autentikator wajib aal2 untuk membuka datanya (migrasi security_wave2).
import { db, ApiError } from './client.js'

const mfaMessage = (error) => {
  const m = error?.message ?? ''
  if (/invalid|expired|code/i.test(m)) return 'Kode salah atau sudah kedaluwarsa. Masukkan kode terbaru dari aplikasi.'
  if (/rate limit|too many/i.test(m)) return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'
  if (/aal2/i.test(m)) return 'Masukkan kode autentikator dulu sebelum mengubah pengaturan ini.'
  return m || 'Terjadi kesalahan'
}

/** { current: 'aal1'|'aal2', next, factors: [faktor TOTP terverifikasi] } */
export async function getMfaState() {
  const auth = db().auth
  const [{ data: level, error }, { data: list }] = await Promise.all([
    auth.mfa.getAuthenticatorAssuranceLevel(),
    auth.mfa.listFactors(),
  ])
  if (error) throw new ApiError(mfaMessage(error))
  return {
    current: level?.currentLevel ?? 'aal1',
    next: level?.nextLevel ?? 'aal1',
    factors: (list?.totp ?? []).filter((f) => f.status === 'verified'),
  }
}

/** Mulai pendaftaran autentikator. Mengembalikan { factorId, qr (data URL SVG), secret }. */
export async function startTotpEnroll() {
  const auth = db().auth
  // Bersihkan pendaftaran lama yang tidak pernah diselesaikan.
  const { data: list } = await auth.mfa.listFactors()
  for (const f of list?.all ?? []) {
    if (f.factor_type === 'totp' && f.status !== 'verified') await auth.mfa.unenroll({ factorId: f.id })
  }
  const { data, error } = await auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: `DeArtra ${new Date().toISOString().slice(0, 10)} ${Math.random().toString(36).slice(2, 6)}`,
  })
  if (error) throw new ApiError(mfaMessage(error))
  const qr = data.totp.qr_code.startsWith('data:')
    ? data.totp.qr_code
    : `data:image/svg+xml;utf-8,${encodeURIComponent(data.totp.qr_code)}`
  return { factorId: data.id, qr, secret: data.totp.secret }
}

/** Verifikasi kode 6 digit. Berhasil = sesi naik ke aal2. */
export async function verifyTotp(factorId, code) {
  const clean = String(code).replace(/\D/g, '')
  if (clean.length !== 6) throw new ApiError('Kode autentikator terdiri dari 6 angka.')
  const { error } = await db().auth.mfa.challengeAndVerify({ factorId, code: clean })
  if (error) throw new ApiError(mfaMessage(error))
}

/** Nonaktifkan autentikator (Supabase mewajibkan sesi aal2). */
export async function removeTotp(factorId) {
  const { error } = await db().auth.mfa.unenroll({ factorId })
  if (error) throw new ApiError(mfaMessage(error))
  await db().auth.refreshSession()
}
