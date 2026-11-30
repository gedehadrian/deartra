// Jasa (listing) milik artist. Insert/update langsung ke tabel, dilindungi RLS.
import { db, unwrap } from './client.js'

const PUBLIC_FIELDS = '*, artist:profiles(id, display_name, bio, identity_verified_at)'

export async function listActiveServices() {
  return unwrap(
    await db().from('services').select(PUBLIC_FIELDS).eq('is_active', true).order('created_at', { ascending: false }),
  )
}

export async function getService(id) {
  return unwrap(await db().from('services').select(PUBLIC_FIELDS).eq('id', id).maybeSingle())
}

export async function listMyServices(artistId) {
  return unwrap(
    await db().from('services').select('*').eq('artist_id', artistId).order('created_at', { ascending: false }),
  )
}

const toRow = (s) => ({
  title: s.title.trim(),
  description: s.description.trim(),
  category: s.category,
  price: Number(s.price),
  delivery_days: Number(s.delivery_days),
  revisions: Number(s.revisions),
  is_active: Boolean(s.is_active),
})

/** Buat (tanpa id) atau ubah (dengan id) jasa milik artist yang sedang login. */
export async function saveService(artistId, service) {
  const q = service.id
    ? db().from('services').update(toRow(service)).eq('id', service.id)
    : db()
        .from('services')
        .insert({ ...toRow(service), artist_id: artistId })
  return unwrap(await q.select('*').single())
}
