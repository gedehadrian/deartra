// API utama DeArtra. Semua aksi yang menyentuh uang atau status order lewat sini.
// Body: { "action": "...", ...data }
import {
  admin, applyDokuResult, corsHeaders, HttpError, json, logOrderEvent, logPaymentEvent,
  markPaid, markUnpaid, PLATFORM_FEE_PERCENT, requireAal2, requireUser,
} from '../_shared/core.ts'
import { maskPii } from '../_shared/privacy.ts'
import { applyKycResult, createKycSession, didit, getKycDecision } from '../_shared/didit.ts'
import { BANKS, namesMatch } from '../_shared/banks.ts'
import {
  checkStatus, config, createCheckout, createVirtualAccount, parseDokuDate, releaseSettlement,
} from '../_shared/doku.ts'

type Ctx = Awaited<ReturnType<typeof requireUser>>

const randomCode = (len: number) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(len))
  return Array.from(bytes, (b) => chars[b % chars.length]).join('')
}

function orderCode() {
  const d = new Date(Date.now() + 7 * 3600000).toISOString().slice(2, 10).replace(/-/g, '')
  return `DA${d}${randomCode(4)}`
}

async function loadOrder(orderId: string) {
  if (!orderId) throw new HttpError(400, 'order_id wajib diisi.')
  const { data } = await admin.from('orders').select('*').eq('id', orderId).maybeSingle()
  if (!data) throw new HttpError(404, 'Order tidak ditemukan.')
  return data
}

function assertParty(order: any, ctx: Ctx, who: 'client' | 'artist' | 'any') {
  // Admin hanya diakui pada sesi dua langkah (aal2).
  const ok =
    ctx.isAdmin ||
    (who !== 'artist' && order.client_id === ctx.user.id) ||
    (who !== 'client' && order.artist_id === ctx.user.id)
  if (!ok) throw new HttpError(403, 'Kamu tidak punya akses ke order ini.')
}

// ---------- Pembayaran ----------
async function createPayment(ctx: Ctx, body: any) {
  let order: any
  if (body.order_id) {
    order = await loadOrder(body.order_id)
    if (order.client_id !== ctx.user.id) throw new HttpError(403, 'Bukan order kamu.')
    if (order.status !== 'awaiting_payment') throw new HttpError(409, 'Order ini tidak menunggu pembayaran.')
  } else {
    const brief = String(body.brief ?? '').trim()
    if (brief.length < 10) throw new HttpError(400, 'Brief minimal 10 karakter.')
    const { data: service } = await admin
      .from('services').select('*').eq('id', body.service_id).eq('is_active', true).maybeSingle()
    if (!service) throw new HttpError(404, 'Jasa tidak ditemukan atau sudah tidak aktif.')
    if (service.artist_id === ctx.user.id) throw new HttpError(400, 'Kamu tidak bisa memesan jasamu sendiri.')
    if (didit.enforce) {
      const { data: artist } = await admin
        .from('profiles').select('identity_verified_at').eq('id', service.artist_id).single()
      if (!artist?.identity_verified_at) {
        throw new HttpError(409, 'Artist ini belum menyelesaikan verifikasi identitas, jadi jasanya belum bisa dipesan.')
      }
    }

    const fee = Math.round((service.price * PLATFORM_FEE_PERCENT) / 100)
    const { data: created, error } = await admin.from('orders').insert({
      code: orderCode(),
      client_id: ctx.user.id,
      artist_id: service.artist_id,
      service_id: service.id,
      service_title: service.title,
      brief,
      amount: service.price,
      platform_fee: fee,
      artist_amount: service.price - fee,
      revisions_allowed: service.revisions,
      delivery_days: service.delivery_days,
    }).select('*').single()
    if (error) throw new HttpError(500, error.message)
    order = created
    await logOrderEvent(order.id, ctx.user.id, 'created', 'Order dibuat')
  }

  // Tutup percobaan bayar lama yang masih pending.
  await admin.from('payments').update({ status: 'expired' }).eq('order_id', order.id).eq('status', 'pending')
  const { count } = await admin.from('payments').select('id', { count: 'exact', head: true }).eq('order_id', order.id)
  const invoice = `${order.code}-${(count ?? 0) + 1}`
  const callbackUrl = `${config.appUrl}/pesanan/${order.id}`

  let checkoutUrl: string
  let requestId: string | null = null
  let expiresAt = new Date(Date.now() + config.paymentDueMinutes * 60000)

  if (config.mode === 'mock') {
    checkoutUrl = `${config.appUrl}/bayar-simulasi/${invoice}`
  } else if (config.vaChannel) {
    const res = await createVirtualAccount({
      invoiceNumber: invoice,
      amount: order.amount,
      itemName: order.service_title,
      customer: { name: ctx.profile.display_name, email: ctx.user.email },
    })
    await logPaymentEvent({ invoice_number: invoice, source: 'virtual_account', body: res.data })
    const va = res.data?.virtual_account_info
    const url = va?.how_to_pay_page
    if (!res.ok || !url) {
      const msg = res.data?.error?.message ?? res.data?.error_messages?.join(', ') ??
        res.data?.message ?? `HTTP ${res.status}`
      throw new HttpError(502, `DOKU menolak pembuatan VA ${config.vaChannel.toUpperCase()}: ${msg}`)
    }
    checkoutUrl = url
    requestId = res.requestId
    const utc = va?.expired_date_utc ? new Date(va.expired_date_utc) : null
    expiresAt = (utc && !Number.isNaN(utc.getTime()) ? utc : parseDokuDate(va?.expired_date)) ?? expiresAt
  } else {
    const res = await createCheckout({
      invoiceNumber: invoice,
      amount: order.amount,
      itemName: order.service_title,
      callbackUrl,
      customer: { id: ctx.user.id, name: ctx.profile.display_name, email: ctx.user.email },
    })
    await logPaymentEvent({ invoice_number: invoice, source: 'checkout', body: res.data })
    const url = res.data?.response?.payment?.url
    if (!res.ok || !url) {
      const msg = res.data?.error_messages?.join(', ') ?? res.data?.message ?? `HTTP ${res.status}`
      throw new HttpError(502, `DOKU menolak pembuatan pembayaran: ${msg}`)
    }
    checkoutUrl = url
    requestId = res.requestId
    expiresAt = parseDokuDate(res.data?.response?.payment?.expired_date) ?? expiresAt
  }

  const { error } = await admin.from('payments').insert({
    order_id: order.id,
    invoice_number: invoice,
    mode: config.mode,
    amount: order.amount,
    checkout_url: checkoutUrl,
    request_id: requestId,
    expires_at: expiresAt.toISOString(),
  })
  if (error) throw new HttpError(500, error.message)
  return { order_id: order.id, invoice_number: invoice, checkout_url: checkoutUrl, mode: config.mode }
}

async function checkPayment(ctx: Ctx, body: any) {
  const order = await loadOrder(body.order_id)
  assertParty(order, ctx, 'any')
  const { data: payment } = await admin
    .from('payments').select('*').eq('order_id', order.id)
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (!payment) return { status: 'none' }

  if (payment.status === 'pending') {
    if (payment.mode === 'mock' || config.mode === 'mock') {
      if (payment.expires_at && new Date(payment.expires_at) < new Date()) {
        await markUnpaid(payment.id, 'expired')
        return { status: 'expired' }
      }
      return { status: 'pending' }
    }
    const res = await checkStatus(payment.invoice_number)
    await logPaymentEvent({ invoice_number: payment.invoice_number, source: 'check_status', body: res.data })
    if (res.ok) return { status: await applyDokuResult(payment, res.data) }
    return { status: 'pending' }
  }
  return { status: payment.status }
}

async function mockPay(ctx: Ctx, body: any) {
  if (config.mode !== 'mock') throw new HttpError(403, 'Simulasi hanya tersedia di mode mock.')
  const { data: payment } = await admin
    .from('payments').select('*, orders(client_id)').eq('invoice_number', body.invoice_number).maybeSingle()
  if (!payment || payment.mode !== 'mock') throw new HttpError(404, 'Tagihan simulasi tidak ditemukan.')
  if ((payment as any).orders?.client_id !== ctx.user.id) throw new HttpError(403, 'Bukan tagihan kamu.')
  await logPaymentEvent({ invoice_number: payment.invoice_number, source: 'mock', body })
  if (body.outcome === 'failed') {
    await markUnpaid(payment.id, 'failed')
    return { status: 'failed', order_id: payment.order_id }
  }
  await markPaid(payment.id, { originalRequestId: `MOCK-${crypto.randomUUID()}`, channel: 'SIMULASI' })
  return { status: 'paid', order_id: payment.order_id }
}

// ---------- Alur pengerjaan ----------
async function deliver(ctx: Ctx, body: any) {
  const order = await loadOrder(body.order_id)
  assertParty(order, ctx, 'artist')
  if (!['in_progress', 'revision_requested'].includes(order.status)) {
    throw new HttpError(409, 'Order ini belum/tidak bisa dikirimi karya.')
  }
  const path = String(body.file_path ?? '')
  const fileName = path.slice(order.id.length + 1)
  if (!path.startsWith(`${order.id}/`) || !fileName || fileName.includes('/')) {
    throw new HttpError(400, 'Lokasi file tidak valid.')
  }
  const { data: files } = await admin.storage.from('deliverables').list(order.id, { search: fileName })
  if (!files?.some((f) => f.name === fileName)) throw new HttpError(400, 'File karya belum terunggah.')

  // Pratinjau ber-watermark (opsional, dibuat browser untuk file gambar). Klien hanya bisa membuka
  // pratinjau ini sampai pesanan disetujui; file asli terbuka setelah selesai (lihat kebijakan storage).
  let previewPath: string | null = null
  if (body.preview_path) {
    const prefix = `${order.id}/pratinjau/`
    const p = String(body.preview_path)
    const previewName = p.slice(prefix.length)
    if (!p.startsWith(prefix) || !previewName || previewName.includes('/')) {
      throw new HttpError(400, 'Lokasi pratinjau tidak valid.')
    }
    const { data: previews } = await admin.storage.from('deliverables')
      .list(`${order.id}/pratinjau`, { search: previewName })
    if (!previews?.some((f) => f.name === previewName)) throw new HttpError(400, 'Pratinjau belum terunggah.')
    previewPath = p
  }
  await admin.from('deliverables').insert({
    order_id: order.id, artist_id: order.artist_id, file_path: path, preview_path: previewPath,
    note: body.note ?? null,
  })
  await admin.from('orders').update({ status: 'delivered', delivered_at: new Date().toISOString() })
    .eq('id', order.id).in('status', ['in_progress', 'revision_requested'])
  await logOrderEvent(order.id, ctx.user.id, 'delivered', body.note || 'Karya dikirim')
  return { status: 'delivered' }
}

async function requestRevision(ctx: Ctx, body: any) {
  const order = await loadOrder(body.order_id)
  assertParty(order, ctx, 'client')
  if (order.status !== 'delivered') throw new HttpError(409, 'Revisi hanya bisa diminta setelah karya dikirim.')
  if (order.revisions_used >= order.revisions_allowed) throw new HttpError(409, 'Jatah revisi sudah habis.')
  const note = String(body.note ?? '').trim()
  if (note.length < 5) throw new HttpError(400, 'Jelaskan revisi yang diminta.')
  await admin.from('orders')
    .update({ status: 'revision_requested', revisions_used: order.revisions_used + 1 })
    .eq('id', order.id).eq('status', 'delivered')
  await logOrderEvent(order.id, ctx.user.id, 'revision_requested', note)
  return { status: 'revision_requested' }
}

async function approve(ctx: Ctx, body: any) {
  const order = await loadOrder(body.order_id)
  assertParty(order, ctx, 'client')
  if (order.status !== 'delivered') throw new HttpError(409, 'Order belum dalam tahap persetujuan.')

  const { data: payment } = await admin
    .from('payments').select('*').eq('order_id', order.id).eq('status', 'paid_held').maybeSingle()
  if (!payment) throw new HttpError(409, 'Pembayaran untuk order ini tidak ditemukan.')

  const update: Record<string, unknown> = { status: 'released', released_at: new Date().toISOString() }
  if (payment.mode !== 'mock' && config.holdSettlement) {
    if (!payment.original_request_id) throw new HttpError(500, 'original_request_id kosong, cek notifikasi DOKU.')
    const res = await releaseSettlement({
      invoiceNumber: payment.invoice_number,
      amount: payment.amount,
      originalRequestId: payment.original_request_id,
    })
    await logPaymentEvent({ invoice_number: payment.invoice_number, source: 'release', body: res.data })
    if (!res.ok) throw new HttpError(502, 'DOKU gagal melepas dana, coba lagi nanti.')
    update.settlement_date = res.data?.transaction?.settlement_date ?? null
    update.settlement_amount = res.data?.transaction?.settlement_amount ?? null
  }

  await admin.from('payments').update(update).eq('id', payment.id).eq('status', 'paid_held')
  await admin.from('orders').update({ status: 'completed', completed_at: new Date().toISOString() })
    .eq('id', order.id).eq('status', 'delivered')
  await admin.from('ledger_entries').update({ status: 'available' })
    .eq('order_id', order.id).eq('type', 'order_earning').eq('status', 'pending')
  await logOrderEvent(order.id, ctx.user.id, 'completed', 'Karya disetujui, dana diteruskan ke artist')
  return { status: 'completed' }
}

async function cancel(ctx: Ctx, body: any) {
  const order = await loadOrder(body.order_id)
  assertParty(order, ctx, 'client')
  if (order.status !== 'awaiting_payment') throw new HttpError(409, 'Order yang sudah dibayar tidak bisa dibatalkan di sini.')
  await admin.from('payments').update({ status: 'expired' }).eq('order_id', order.id).eq('status', 'pending')
  await admin.from('orders').update({ status: 'cancelled' }).eq('id', order.id).eq('status', 'awaiting_payment')
  await logOrderEvent(order.id, ctx.user.id, 'cancelled', 'Order dibatalkan sebelum dibayar')
  return { status: 'cancelled' }
}

// ---------- Saldo & penarikan ----------
async function kycName(artistId: string) {
  const { data } = await admin
    .from('artist_verifications').select('status, verified_name').eq('artist_id', artistId).maybeSingle()
  return data?.status === 'approved' ? data.verified_name : null
}

// Simpan atau ganti rekening tujuan penarikan. Wajib dua langkah karena pembajak akun biasanya mengganti rekening dulu.
async function savePayoutAccount(ctx: Ctx, body: any) {
  if (ctx.profile.role !== 'artist') throw new HttpError(403, 'Hanya artist yang punya rekening penarikan.')
  requireAal2(ctx, 'Menyimpan rekening wajib verifikasi dua langkah. Aktifkan autentikator di Pengaturan.')
  const code = String(body.bank_code ?? '')
  const bankName = BANKS[code]
  const number = String(body.account_number ?? '').replace(/[\s-]/g, '')
  const name = String(body.account_name ?? '').replace(/\s+/g, ' ').trim()
  if (!bankName) throw new HttpError(400, 'Pilih bank atau e-wallet dari daftar.')
  if (!/^\d{5,20}$/.test(number)) throw new HttpError(400, 'Nomor rekening harus 5–20 angka.')
  if (name.length < 3 || name.length > 120) throw new HttpError(400, 'Isi nama pemilik rekening.')

  const matches = namesMatch(name, await kycName(ctx.user.id))
  if (didit.enforce && !matches) {
    throw new HttpError(409, 'Nama pemilik rekening harus sama dengan nama di KTP yang sudah diverifikasi.')
  }
  const { error } = await admin.from('payout_accounts').upsert({
    artist_id: ctx.user.id, bank_code: code, bank_name: bankName, account_number: number,
    account_name: name, name_matches_kyc: matches,
  }, { onConflict: 'artist_id' })
  if (error) throw new HttpError(500, 'Gagal menyimpan rekening.')
  return { saved: true, name_matches_kyc: matches }
}

async function requestWithdrawal(ctx: Ctx, body: any) {
  if (ctx.profile.role !== 'artist') throw new HttpError(403, 'Hanya artist yang bisa menarik saldo.')
  requireAal2(ctx, 'Penarikan dana wajib verifikasi dua langkah. Aktifkan autentikator di Pengaturan.')
  if (didit.enforce) {
    const { data: me } = await admin.from('profiles').select('identity_verified_at').eq('id', ctx.user.id).single()
    if (!me?.identity_verified_at) throw new HttpError(403, 'Selesaikan verifikasi identitas di Studio sebelum menarik dana.')
  }
  const amount = Math.floor(Number(body.amount))
  if (!Number.isFinite(amount) || amount < 10000) throw new HttpError(400, 'Minimal penarikan Rp10.000.')

  // Dana hanya dikirim ke rekening tersimpan, bukan rekening yang diketik saat itu.
  const { data: account } = await admin
    .from('payout_accounts').select('*').eq('artist_id', ctx.user.id).maybeSingle()
  if (!account) throw new HttpError(409, 'Simpan rekening penarikan dulu.')
  if (didit.enforce && !account.name_matches_kyc) {
    throw new HttpError(409, 'Nama pemilik rekening belum cocok dengan nama di KTP. Perbarui rekeningmu.')
  }

  // Cek saldo + catat penarikan dalam satu transaksi berkunci (tahan klik ganda / permintaan paralel).
  const { data: id, error } = await admin.rpc('request_withdrawal_atomic', {
    p_artist: ctx.user.id, p_amount: amount, p_bank: account.bank_name,
    p_number: account.account_number, p_name: account.account_name,
  })
  if (error) {
    if (/saldo_tidak_cukup/.test(error.message)) throw new HttpError(409, 'Saldo yang bisa ditarik tidak cukup.')
    throw new HttpError(500, 'Gagal mencatat penarikan.')
  }
  return { status: 'requested', id }
}

async function processWithdrawal(ctx: Ctx, body: any) {
  if (ctx.profile.role !== 'admin') throw new HttpError(403, 'Khusus admin.')
  requireAal2(ctx, 'Admin wajib verifikasi dua langkah sebelum memproses penarikan.')
  const decision = body.decision === 'paid' ? 'paid' : body.decision === 'rejected' ? 'rejected' : null
  if (!decision) throw new HttpError(400, 'decision harus paid atau rejected.')
  const { data: w } = await admin.from('withdrawals')
    .update({ status: decision, admin_note: body.note ?? null, processed_at: new Date().toISOString() })
    .eq('id', body.withdrawal_id).eq('status', 'requested').select('id').maybeSingle()
  if (!w) throw new HttpError(409, 'Penarikan sudah diproses atau tidak ditemukan.')
  await admin.from('ledger_entries')
    .update({ status: decision === 'paid' ? 'paid_out' : 'reversed' })
    .eq('withdrawal_id', w.id)
  return { status: decision }
}

// ---------- Verifikasi identitas artist (Didit) ----------
async function kycStart(ctx: Ctx) {
  if (ctx.profile.role !== 'artist') throw new HttpError(403, 'Verifikasi identitas khusus artist.')
  const { data: current } = await admin
    .from('artist_verifications').select('status').eq('artist_id', ctx.user.id).maybeSingle()
  if (current?.status === 'approved' || current?.status === 'in_review') return { status: current.status }

  const res = await createKycSession(ctx.user.id, `${config.appUrl}/studio?kyc=selesai`)
  if (!res.ok || !res.data?.url || !res.data?.session_id) {
    throw new HttpError(502, `Layanan verifikasi menolak membuat sesi (HTTP ${res.status}). Coba lagi nanti.`)
  }
  const { error } = await admin.from('artist_verifications').upsert({
    artist_id: ctx.user.id, status: 'in_progress', session_id: String(res.data.session_id),
    verified_name: null, decided_at: null,
  }, { onConflict: 'artist_id' })
  if (error) throw new HttpError(500, 'Gagal mencatat sesi verifikasi.')
  return { status: 'in_progress', url: res.data.url }
}

// Cek langsung ke Didit (mis. saat artist kembali dari halaman verifikasi sebelum webhook tiba).
async function kycStatus(ctx: Ctx) {
  const { data: current } = await admin
    .from('artist_verifications').select('status, session_id').eq('artist_id', ctx.user.id).maybeSingle()
  if (!current) return { status: 'not_started' }
  if (current.session_id && ['in_progress', 'in_review'].includes(current.status)) {
    const res = await getKycDecision(current.session_id)
    if (res.ok) {
      const status = await applyKycResult(admin, ctx.user.id, current.session_id, res.data?.status, res.data)
      return { status: status ?? current.status }
    }
  }
  return { status: current.status }
}

const actions: Record<string, (ctx: Ctx, body: any) => Promise<unknown>> = {
  create_payment: createPayment,
  check_payment: checkPayment,
  mock_pay: mockPay,
  deliver,
  request_revision: requestRevision,
  approve,
  cancel,
  request_withdrawal: requestWithdrawal,
  save_payout_account: savePayoutAccount,
  process_withdrawal: processWithdrawal,
  kyc_start: kycStart,
  kyc_status: kycStatus,
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  try {
    const body = await req.json().catch(() => ({}))
    if (body.action === 'config') {
      return json({ mode: config.mode, fee_percent: PLATFORM_FEE_PERCENT, kyc_required: didit.enforce })
    }
    const handler = actions[body.action]
    if (!handler) throw new HttpError(400, 'Aksi tidak dikenal.')
    const ctx = await requireUser(req)
    return json(await handler(ctx, body))
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500
    if (status === 500) console.error(maskPii(err instanceof Error ? (err.stack ?? err.message) : String(err)))
    return json({ error: err instanceof Error ? err.message : 'Terjadi kesalahan' }, status)
  }
})
