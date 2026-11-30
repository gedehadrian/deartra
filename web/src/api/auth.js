import { db, unwrap, ApiError } from './client.js'
import { LEGAL_VERSION } from '../lib/constants.js'

const authMessage = (error) => {
  const m = error?.message ?? ''
  if (/Database error saving new user/i.test(m)) {
    return 'Pendaftaran ditolak. Pastikan kamu menyetujui S&K, Kebijakan Privasi, dan berusia minimal 18 tahun.'
  }
  if (/already registered/i.test(m)) return 'Email ini sudah terdaftar. Silakan masuk.'
  if (/rate limit/i.test(m)) return 'Terlalu banyak permintaan. Coba lagi beberapa menit lagi.'
  if (/should be different/i.test(m)) return 'Kata sandi baru harus berbeda dari yang lama.'
  if (/reauthentication|recent login/i.test(m))
    return 'Demi keamanan, keluar lalu masuk lagi sebelum mengganti kata sandi.'
  return m || 'Terjadi kesalahan'
}

/**
 * role: 'client' | 'artist'. Mengembalikan { session } (null bila wajib konfirmasi email).
 * agreed: pengguna sudah mencentang S&K + Kebijakan Privasi dan menyatakan usia 18+.
 * Database menolak pendaftaran tanpa metadata persetujuan (lihat migrasi compliance_wave1).
 */
export async function signUp({ email, password, displayName, role, agreed }) {
  if (!agreed) throw new ApiError('Setujui S&K, Kebijakan Privasi, dan konfirmasi usia 18+ dulu.', 400)
  const { data, error } = await db().auth.signUp({
    email,
    password,
    options: {
      data: {
        role: role === 'artist' ? 'artist' : 'client',
        display_name: displayName.trim(),
        terms_version: LEGAL_VERSION,
        privacy_version: LEGAL_VERSION,
        age_confirmed: true,
      },
      emailRedirectTo: `${window.location.origin}/masuk`,
    },
  })
  if (error) throw new ApiError(authMessage(error), error.status)
  return { session: data.session }
}

/** Kirim email berisi tautan untuk mengatur ulang kata sandi. */
export async function requestPasswordReset(email) {
  const { error } = await db().auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/atur-sandi`,
  })
  if (error) throw new ApiError(authMessage(error), error.status)
}

export async function updatePassword(password) {
  const { error } = await db().auth.updateUser({ password })
  if (error) throw new ApiError(authMessage(error), error.status)
}

/** Supabase mengirim tautan konfirmasi ke email baru; email berubah setelah tautan diklik. */
export async function updateEmail(email) {
  const { error } = await db().auth.updateUser(
    { email: email.trim() },
    { emailRedirectTo: `${window.location.origin}/pengaturan` },
  )
  if (error) throw new ApiError(authMessage(error), error.status)
}

export async function listMyConsents() {
  return unwrap(
    await db()
      .from('user_consents')
      .select('document, version, accepted_at')
      .order('accepted_at', { ascending: false }),
  )
}

export async function signIn({ email, password }) {
  const { data, error } = await db().auth.signInWithPassword({ email, password })
  if (error) {
    const msg = error.message === 'Invalid login credentials' ? 'Email atau kata sandi salah.' : error.message
    throw new ApiError(msg, error.status)
  }
  return data.session
}

export const signOut = () => db().auth.signOut()

export async function getSession() {
  const { data } = await db().auth.getSession()
  return data.session
}

/** callback(session) dipanggil setiap status login berubah. Mengembalikan fungsi unsubscribe. */
export function onAuthChange(callback) {
  const { data } = db().auth.onAuthStateChange((_event, session) => callback(session))
  return () => data.subscription.unsubscribe()
}

export async function getProfile(userId) {
  return unwrap(await db().from('profiles').select('*').eq('id', userId).maybeSingle())
}

export async function updateProfile(userId, { displayName, bio }) {
  return unwrap(
    await db()
      .from('profiles')
      .update({ display_name: displayName.trim(), bio: bio?.trim() || null })
      .eq('id', userId)
      .select('*')
      .single(),
  )
}
