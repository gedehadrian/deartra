// Verifikasi identitas artist lewat Didit. Foto KTP dan selfie diproses Didit; DeArtra hanya menyimpan
// status dan nama sesuai dokumen (lihat migrasi artist_kyc).
import { db, unwrap, invoke } from './client.js'

/** { status, verified_name, decided_at } atau null bila belum pernah memulai. */
export async function getMyVerification(artistId) {
  return unwrap(
    await db()
      .from('artist_verifications')
      .select('status, verified_name, decided_at, updated_at')
      .eq('artist_id', artistId)
      .maybeSingle(),
  )
}

/** Buat sesi verifikasi lalu arahkan browser ke halaman Didit. */
export async function startVerification() {
  const res = await invoke('kyc_start')
  if (res.url) window.location.assign(res.url)
  return res
}

/** Tanyakan hasil terbaru ke Didit (dipakai saat kembali dari halaman verifikasi). */
export const refreshVerification = () => invoke('kyc_status')

/** Samakan penulisan nama untuk membandingkan nama KTP dengan nama pemilik rekening. */
export const normalizeName = (name = '') =>
  name
    .toUpperCase()
    .replace(/[^A-Z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
