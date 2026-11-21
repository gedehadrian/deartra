import { db, unwrap, ApiError } from './client.js'

/** role: 'client' | 'artist'. Mengembalikan { session } (null bila wajib konfirmasi email). */
export async function signUp({ email, password, displayName, role }) {
  const { data, error } = await db().auth.signUp({
    email,
    password,
    options: {
      data: { role: role === 'artist' ? 'artist' : 'client', display_name: displayName.trim() },
      emailRedirectTo: `${window.location.origin}/masuk`,
    },
  })
  if (error) throw new ApiError(error.message, error.status)
  return { session: data.session }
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
