import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  approveOrder,
  cancelOrder,
  checkPayment,
  deliverWork,
  getDeliverableUrl,
  getOrderDetail,
  goToCheckout,
  requestRevision,
  retryPayment,
} from '../api/orders.js'
import { useAuth } from '../hooks/useAuth.jsx'
import { useAction, useAsync } from '../hooks/useAsync.js'
import { ORDER_EVENT_LABEL, ORDER_STATUS, PAYMENT_STATUS, PLATFORM_FEE_PERCENT } from '../lib/constants.js'
import { formatDate, formatRupiah } from '../lib/format.js'
import { PREVIEWABLE } from '../lib/watermark.js'
import { Alert, Button, Card, Field, Input, Loading, PageHeader, StatusBadge, Textarea } from '../components/ui.jsx'
import { OrderTrack, Receipt } from '../components/print.jsx'

export default function OrderDetail() {
  const { id } = useParams()
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()
  const { data, error: loadError, reload } = useAsync(() => getOrderDetail(id), [id])
  const [act, busy, error] = useAction()

  // Saat dibuka, cek status bayar ke server (penting bila notifikasi DOKU terlambat).
  useEffect(() => {
    checkPayment(id)
      .then((r) => r.status !== 'none' && reload())
      .catch(() => {})
  }, [id, reload])

  const run = (key, fn) =>
    act(key, async () => {
      await fn()
      await reload()
    })

  if (data === undefined && !loadError) return <Loading />
  if (loadError || !data?.order) return <Alert>{loadError?.message ?? 'Order tidak ditemukan.'}</Alert>
  const { order, latestPayment: payment, deliverables, events } = data
  const isClient = order.client_id === user.id
  const isArtist = order.artist_id === user.id
  // File asli terbuka untuk klien setelah pesanan disetujui (aturan yang sama di kebijakan storage).
  const canOriginal = isArtist || isAdmin || order.status === 'completed'

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-6">
        <div>
          <Link to="/pesanan" className="mono inline-flex min-h-11 items-center hover:underline">
            ← Semua pesanan
          </Link>
          <PageHeader
            section={order.code}
            title={order.service_title}
            subtitle={
              'Klien ' + (order.client?.display_name ?? '–') + ' · Artist ' + (order.artist?.display_name ?? '–')
            }
            action={<StatusBadge map={ORDER_STATUS} value={order.status} />}
          />
          <OrderTrack status={order.status} />
        </div>
        {error && <Alert>{error}</Alert>}

        <Card className="next-step">
          <p className="mono mb-3">Langkah berikutnya</p>
          <NextStep
            order={order}
            payment={payment}
            isClient={isClient}
            isArtist={isArtist}
            busy={busy}
            run={run}
            act={act}
            navigate={navigate}
            revisionNote={events.findLast((event) => event.type === 'revision_requested')?.note}
          />
        </Card>

        <Card>
          <h2 className="mb-2 font-display text-lg font-bold">Brief</h2>
          <p className="whitespace-pre-line text-body">{order.brief}</p>
        </Card>

        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold">Karya yang dikirim</h2>
            {deliverables.length > 0 && (isClient || isArtist) && (
              <Link
                to={`/bantuan?kategori=konten&pesanan=${encodeURIComponent(order.code)}`}
                className="mono inline-flex min-h-11 items-center text-sm underline underline-offset-4"
              >
                Laporkan karya
              </Link>
            )}
          </div>
          {deliverables.length === 0 ? (
            <p className="text-body">Belum ada karya yang dikirim.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {deliverables.map((d, i) => (
                <li key={d.id} className="flex flex-col gap-3 border border-dashed bg-panel p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-semibold">
                      {i === 0 ? 'Versi terbaru' : `Versi ${deliverables.length - i}`} · {formatDate(d.created_at)}
                    </span>
                    {canOriginal && (
                      <button
                        className="mono inline-flex min-h-11 items-center underline underline-offset-4"
                        onClick={async () => window.open(await getDeliverableUrl(d.file_path), '_blank', 'noopener')}
                      >
                        Unduh file asli
                      </button>
                    )}
                  </div>
                  {d.preview_path && (i === 0 || !canOriginal) && <PreviewImage path={d.preview_path} />}
                  {!canOriginal && (
                    <p className="text-sm text-muted">
                      {d.preview_path
                        ? 'Ini pratinjau ber-watermark. File asli bisa diunduh setelah kamu menyetujui karya.'
                        : 'File ini tidak punya pratinjau gambar. File asli bisa diunduh setelah kamu menyetujui karya; minta artist mengirim pratinjau lewat revisi bila perlu.'}
                    </p>
                  )}
                  {d.note && <p className="text-sm text-body">{d.note}</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="flex flex-col gap-6">
        <Card>
          <Receipt
            title="Rincian dana"
            rows={[
              ['Total pesanan', formatRupiah(order.amount)],
              ['Komisi DeArtra (' + PLATFORM_FEE_PERCENT + '%)', '− ' + formatRupiah(order.platform_fee)],
            ]}
            total={['Bagian artist', formatRupiah(order.artist_amount)]}
          />
          {payment && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-muted">Pembayaran</span>
              <StatusBadge map={PAYMENT_STATUS} value={payment.status} />
            </div>
          )}
          {order.due_at && <p className="mt-3 text-sm text-muted">Tenggat: {formatDate(order.due_at)}</p>}
          <p className="mt-1 text-sm text-muted">
            Revisi: {order.revisions_used} dari {order.revisions_allowed}
          </p>
        </Card>

        <Card>
          <h2 className="mb-3 font-display text-lg font-bold">Riwayat</h2>
          <ol className="order-log">
            {events.map((ev) => (
              <li key={ev.id}>
                <div>
                  <p className="text-sm font-semibold">{ORDER_EVENT_LABEL[ev.type] ?? ev.type}</p>
                  {ev.note && ev.note !== ORDER_EVENT_LABEL[ev.type] && <p className="text-sm text-body">{ev.note}</p>}
                  <time dateTime={ev.created_at} className="mono text-muted">
                    {formatDate(ev.created_at)}
                  </time>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  )
}

function PreviewImage({ path }) {
  const { data: url, error } = useAsync(() => getDeliverableUrl(path), [path])
  if (error) return <p className="text-sm text-muted">Pratinjau tidak bisa dimuat.</p>
  if (!url) return <div className="aspect-video w-full animate-pulse bg-white motion-reduce:animate-none" />
  return (
    <img
      src={url}
      alt="Pratinjau karya ber-watermark"
      loading="lazy"
      className="max-h-[480px] w-full border bg-white object-contain"
    />
  )
}

function NextStep({ order, payment, isClient, isArtist, busy, run, act, navigate, revisionNote }) {
  const [note, setNote] = useState('')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [confirmCancel, setConfirmCancel] = useState(false)

  if (order.status === 'awaiting_payment' && isClient) {
    const canResume = payment?.status === 'pending' && payment.checkout_url
    return (
      <div>
        <h2 className="font-display text-lg font-bold">Selesaikan pembayaran</h2>
        <p className="mt-1 text-sm text-body">
          Dana kamu ditahan dengan aman dan baru diteruskan ke artist setelah kamu menyetujui karya.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {canResume ? (
            <Button
              loading={busy === 'resume'}
              disabled={Boolean(busy)}
              onClick={() => act('resume', () => goToCheckout(payment.checkout_url, payment.mode, navigate))}
            >
              Lanjutkan pembayaran
            </Button>
          ) : (
            <Button
              loading={busy === 'retry'}
              disabled={Boolean(busy)}
              onClick={() =>
                act('retry', async () => {
                  const res = await retryPayment(order.id)
                  goToCheckout(res.checkout_url, res.mode, navigate)
                })
              }
            >
              Buat tagihan baru
            </Button>
          )}
          <Button
            variant="danger"
            disabled={Boolean(busy)}
            aria-expanded={confirmCancel}
            aria-controls="cancel-order"
            onClick={() => setConfirmCancel(!confirmCancel)}
          >
            Batalkan pesanan
          </Button>
        </div>
        <div id="cancel-order" hidden={!confirmCancel} className="mt-4 border-t border-dashed pt-4">
          <p className="mb-3 text-sm">Batalkan pesanan dan tagihan ini?</p>
          <Button
            variant="danger"
            loading={busy === 'cancel'}
            disabled={Boolean(busy)}
            onClick={() => run('cancel', () => cancelOrder(order.id))}
          >
            Ya, batalkan pesanan
          </Button>
        </div>
      </div>
    )
  }

  if (['in_progress', 'revision_requested'].includes(order.status) && isArtist) {
    return (
      <div>
        <h2 className="font-display text-lg font-bold">
          {order.status === 'revision_requested' ? 'Kirim hasil revisi' : 'Kirim karya'}
        </h2>
        <p className="mt-1 text-sm text-body">
          Unggah file final (maks. 25 MB). Klien hanya melihat pratinjau ber-watermark sampai menyetujui karya.
        </p>
        {revisionNote && order.status === 'revision_requested' && (
          <p className="mt-3 whitespace-pre-wrap border-t border-dashed pt-2 text-sm">
            <strong>Catatan revisi</strong>
            <br />
            {revisionNote}
          </p>
        )}
        <form
          autoComplete="off"
          className="mt-4 flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (busy) return
            run('deliver', async () => {
              await deliverWork(order, file, note, preview)
              setNote('')
              setFile(null)
              setPreview(null)
            })
          }}
        >
          <Field label="File karya" htmlFor="file">
            <Input
              id="file"
              name="file"
              type="file"
              required
              accept="image/png,image/jpeg,image/webp,image/gif,.pdf,.zip,.psd"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </Field>
          {file && !PREVIEWABLE.includes(file.type) && (
            <Field
              label="Gambar pratinjau (disarankan)"
              hint="File PDF/ZIP/PSD tidak bisa dipratinjau otomatis. Lampirkan tangkapan layar; watermark ditambahkan otomatis."
              htmlFor="preview"
            >
              <Input
                id="preview"
                name="preview"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => setPreview(e.target.files?.[0] ?? null)}
              />
            </Field>
          )}
          <Field label="Catatan untuk klien (opsional)" htmlFor="note">
            <Textarea id="note" name="note" value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <Button type="submit" loading={busy === 'deliver'}>
            Kirim ke klien
          </Button>
        </form>
      </div>
    )
  }

  if (order.status === 'delivered' && isClient) {
    const revisionsLeft = order.revisions_allowed - order.revisions_used
    return (
      <div>
        <h2 className="font-display text-lg font-bold">Periksa karyanya</h2>
        <p className="mt-1 text-sm text-body">
          Periksa pratinjau di bawah. Kalau sudah sesuai, setujui supaya dana diteruskan ke artist dan file asli
          terbuka. Masih ada {revisionsLeft}× revisi.
        </p>
        <div className="mt-4 flex flex-col gap-3">
          <Button
            loading={busy === 'approve'}
            disabled={Boolean(busy)}
            onClick={() => run('approve', () => approveOrder(order.id))}
          >
            Setujui & teruskan dana
          </Button>
          {revisionsLeft > 0 && (
            <form
              autoComplete="off"
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault()
                if (busy) return
                run('revision', async () => {
                  await requestRevision(order.id, note)
                  setNote('')
                })
              }}
            >
              <Field label="Catatan revisi" htmlFor="revision-note">
                <Textarea
                  id="revision-note"
                  name="revision-note"
                  required
                  placeholder="Misal: Tambahkan garis tepi…"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              </Field>
              <Button variant="outline" type="submit" loading={busy === 'revision'} disabled={Boolean(busy)}>
                Minta revisi
              </Button>
            </form>
          )}
        </div>
      </div>
    )
  }

  const messages = {
    awaiting_payment: 'Menunggu klien menyelesaikan pembayaran.',
    in_progress: 'Pembayaran aman di DeArtra. Artist sedang mengerjakan karyamu.',
    revision_requested: 'Artist sedang mengerjakan revisi.',
    delivered: 'Karya sudah dikirim, menunggu persetujuan klien.',
    completed: isArtist
      ? 'Order selesai. Dana sudah masuk ke saldo yang bisa ditarik.'
      : 'Pesanan selesai. Kamu bisa mengunduh karya di bawah.',
    cancelled: 'Order ini dibatalkan.',
    refunded: 'Dana order ini sudah dikembalikan ke klien.',
  }
  return (
    <div className="grid gap-2">
      <p>{messages[order.status]}</p>
      {order.status === 'revision_requested' && revisionNote && (
        <p className="whitespace-pre-wrap border-t border-dashed pt-2 text-sm">
          <strong>Catatan revisi</strong>
          <br />
          {revisionNote}
        </p>
      )}
    </div>
  )
}
