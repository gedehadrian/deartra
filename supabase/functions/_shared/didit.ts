// Klien Didit untuk verifikasi identitas artist (KYC).
// Secret: DIDIT_API_KEY (scope sessions:write + decisions:read, tanpa media), DIDIT_WEBHOOK_SECRET, DIDIT_WORKFLOW_ID.
// KYC_ENFORCE=true mewajibkan artist lolos verifikasi sebelum jasanya bisa dipesan dan sebelum menarik dana.

const env = (key: string, fallback = '') => Deno.env.get(key) ?? fallback

export const didit = {
  apiKey: env('DIDIT_API_KEY'),
  webhookSecret: env('DIDIT_WEBHOOK_SECRET'),
  workflowId: env('DIDIT_WORKFLOW_ID'),
  baseUrl: env('DIDIT_BASE_URL', 'https://verification.didit.me').replace(/\/$/, ''),
  enforce: env('KYC_ENFORCE', 'false') === 'true',
}

export type KycStatus = 'not_started' | 'in_progress' | 'in_review' | 'approved' | 'declined' | 'expired'

/** Status Didit (string persis, peka huruf besar/kecil) -> status DeArtra. */
export function mapDiditStatus(status: unknown): KycStatus {
  switch (status) {
    case 'Approved':
      return 'approved'
    case 'Declined':
      return 'declined'
    case 'In Review':
    case 'Resubmitted':
      return 'in_review'
    case 'Expired':
    case 'Abandoned':
    case 'Kyc Expired':
      return 'expired'
    default:
      return 'in_progress'
  }
}

/** Nama sesuai dokumen dari keputusan Didit. Hanya nama yang disimpan; NIK, tanggal lahir, dan foto tidak. */
export function verifiedNameFrom(decision: any): string | null {
  const id = decision?.id_verifications?.[0] ?? decision?.id_verification
  const full = id?.full_name ?? [id?.first_name, id?.last_name].filter(Boolean).join(' ')
  const name = String(full ?? '').replace(/\s+/g, ' ').trim()
  return name ? name.slice(0, 120) : null
}

async function call(method: 'GET' | 'POST', path: string, body?: unknown) {
  if (!didit.apiKey) throw new Error('DIDIT_API_KEY belum diisi')
  const res = await fetch(`${didit.baseUrl}${path}`, {
    method,
    headers: {
      'x-api-key': didit.apiKey,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let data: any = null
  try { data = JSON.parse(text) } catch { data = { raw: text.slice(0, 500) } }
  return { ok: res.ok, status: res.status, data }
}

export function createKycSession(artistId: string, callback: string) {
  if (!didit.workflowId) throw new Error('DIDIT_WORKFLOW_ID belum diisi')
  return call('POST', '/v3/session/', { workflow_id: didit.workflowId, vendor_data: artistId, callback })
}

export function getKycDecision(sessionId: string) {
  return call('GET', `/v3/session/${encodeURIComponent(sessionId)}/decision/`)
}

const enc = new TextEncoder()

function hex(buf: ArrayBuffer) {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys)
  if (v !== null && typeof v === 'object') {
    return Object.keys(v as Record<string, unknown>).sort().reduce((acc, k) => {
      acc[k] = sortKeys((v as Record<string, unknown>)[k])
      return acc
    }, {} as Record<string, unknown>)
  }
  return v
}

async function hmacHex(message: string) {
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(didit.webhookSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  )
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(message)))
}

/**
 * Verifikasi webhook Didit. X-Timestamp wajib maksimal 5 menit dari jam server (tolak replay), lalu salah satu:
 * - X-Signature-V2: HMAC-SHA256 (hex) atas JSON kanonik (kunci diurutkan, ringkas), atau
 * - X-Signature: HMAC-SHA256 (hex) atas body mentah persis seperti diterima.
 * Kunci = signing secret apa adanya (termasuk awalan whsec_).
 */
export async function verifyDiditWebhook(headers: Headers, rawBody: string, now = Date.now()) {
  const timestamp = Number(headers.get('x-timestamp') ?? '')
  if (!didit.webhookSecret || !Number.isFinite(timestamp)) return false
  if (Math.abs(Math.floor(now / 1000) - timestamp) > 300) return false

  const v2 = (headers.get('x-signature-v2') ?? '').trim().toLowerCase()
  if (v2) {
    try {
      if (safeEqual(await hmacHex(JSON.stringify(sortKeys(JSON.parse(rawBody)))), v2)) return true
    } catch { /* body bukan JSON */ }
  }
  const legacy = (headers.get('x-signature') ?? '').trim().toLowerCase()
  return Boolean(legacy) && safeEqual(await hmacHex(rawBody), legacy)
}

/** Terapkan status Didit ke DeArtra (dipakai webhook dan cek manual). Sesi harus sesi terbaru artist itu. */
export async function applyKycResult(
  db: { from: (t: string) => any },
  artistId: string,
  sessionId: string,
  diditStatus: unknown,
  decision: unknown,
): Promise<KycStatus | null> {
  const { data: current } = await db
    .from('artist_verifications').select('session_id, status').eq('artist_id', artistId).maybeSingle()
  if (!current || current.session_id !== sessionId) return null
  if (current.status === 'approved') return 'approved'

  const status = mapDiditStatus(diditStatus)
  const update: Record<string, unknown> = { status }
  if (status === 'approved' || status === 'declined') update.decided_at = new Date().toISOString()
  if (status === 'approved') update.verified_name = verifiedNameFrom(decision)
  await db.from('artist_verifications').update(update).eq('artist_id', artistId).eq('session_id', sessionId)
  await db.from('profiles')
    .update({ identity_verified_at: status === 'approved' ? new Date().toISOString() : null })
    .eq('id', artistId)
  return status
}
