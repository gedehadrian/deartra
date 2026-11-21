// Pembungkus pemanggilan Edge Function "api" + normalisasi error.
import { supabase, isConfigured } from '../lib/supabase.js'

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function db() {
  if (!isConfigured) throw new ApiError('Supabase belum dikonfigurasi (lihat web/.env.example).', 0)
  return supabase
}

/** Lempar ApiError bila query Supabase gagal, kembalikan data bila sukses. */
export function unwrap({ data, error }) {
  if (error) throw new ApiError(error.message, error.code)
  return data
}

/** Panggil aksi di Edge Function `api`. Lihat docs/api.md untuk daftar aksi. */
export async function invoke(action, payload = {}) {
  const { data, error } = await db().functions.invoke('api', { body: { action, ...payload } })
  if (error) {
    let message = error.message
    let status = error.context?.status
    try {
      const body = await error.context?.json?.()
      if (body?.error) message = body.error
    } catch {
      /* body bukan JSON */
    }
    throw new ApiError(message, status)
  }
  return data
}
