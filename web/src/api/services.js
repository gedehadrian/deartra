// Jasa (listing) milik artist. Insert/update langsung ke tabel, dilindungi RLS.
import { db, unwrap, ApiError } from './client.js'

const MEDIA_BUCKET = 'service-media'
export const MAX_SERVICE_IMAGES = 3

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
  image_paths: (s.image_paths ?? []).slice(0, MAX_SERVICE_IMAGES),
})

/** Buat (tanpa id) atau ubah (dengan id) jasa milik artist yang sedang login. */
export async function saveService(artistId, service) {
  const q = service.id
    ? db().from('services').update(toRow(service)).eq('id', service.id)
    : db()
        .from('services')
        .insert({ ...toRow(service), artist_id: artistId })
  const saved = unwrap(await q.select('*').single())
  // Bersihkan gambar yang dilepas dari jasa ini (abaikan bila gagal; file tetap di folder artist).
  const removed = (service.original_image_paths ?? []).filter((p) => !saved.image_paths.includes(p))
  if (removed.length) await db().storage.from(MEDIA_BUCKET).remove(removed)
  return saved
}

/** URL publik gambar contoh jasa. */
export function serviceImageUrl(path) {
  return db().storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl
}

/** Perkecil gambar di browser (sisi terpanjang maks. 1600 px, WebP) supaya hemat kuota dan cepat dimuat. */
async function shrink(file, maxSide = 1600) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close?.()
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new ApiError('Gagal memproses gambar.'))), 'image/webp', 0.85),
  )
}

/** Unggah satu gambar contoh ke folder artist. Mengembalikan path untuk disimpan di jasa. */
export async function uploadServiceImage(artistId, file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new ApiError('Gambar contoh harus JPG, PNG, atau WEBP.')
  }
  if (file.size > 15 * 1024 * 1024) throw new ApiError('Ukuran gambar maksimal 15 MB sebelum diperkecil.')
  const blob = await shrink(file)
  const path = `${artistId}/${crypto.randomUUID()}.webp`
  const { error } = await db()
    .storage.from(MEDIA_BUCKET)
    .upload(path, blob, { contentType: 'image/webp', upsert: false })
  if (error) throw new ApiError(error.message)
  return path
}
