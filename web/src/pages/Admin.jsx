import { useState } from 'react'
import { Link } from 'react-router-dom'
import { listAllOrders, listAllWithdrawals, listPaymentEvents, processWithdrawal } from '../api/admin.js'
import { listAllComplaints, updateComplaint } from '../api/support.js'
import { normalizeName } from '../api/kyc.js'
import { useAction, useAsync } from '../hooks/useAsync.js'
import {
  COMPLAINT_CATEGORY,
  COMPLAINT_STATUS,
  ORDER_STATUS,
  PAYMENT_STATUS,
  WITHDRAWAL_STATUS,
} from '../lib/constants.js'
import { formatDate, formatRupiah } from '../lib/format.js'
import { Alert, Button, Card, Field, Loading, PageHeader, Select, StatusBadge, Textarea } from '../components/ui.jsx'
import { ChipButton } from '../components/print.jsx'

const sections = [
  ['orders', 'Pesanan'],
  ['withdrawals', 'Penarikan'],
  ['complaints', 'Pengaduan'],
  ['events', 'Log pembayaran'],
]

function OrdersTable({ orders }) {
  if (!orders.length) return <Card>Belum ada pesanan.</Card>

  return (
    <div className="surface admin-table" role="region" aria-label="Tabel pesanan" tabIndex={0} data-lenis-prevent>
      <table className="w-full min-w-[690px] text-left text-sm">
        <caption className="sr-only">Daftar pesanan terbaru</caption>
        <thead className="border-b">
          <tr>
            {['Pesanan', 'Total', 'Status pesanan', 'Pembayaran', 'Dibuat'].map((label) => (
              <th key={label} scope="col" className="p-3">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const payment = order.payments?.[0]
            return (
              <tr key={order.id} className="border-b last:border-0">
                <td className="p-3">
                  <Link
                    to={`/pesanan/${order.id}`}
                    className="mono inline-flex min-h-11 items-center underline underline-offset-4"
                  >
                    {order.code}
                  </Link>
                  <p className="text-body">{order.service_title}</p>
                </td>
                <td className="amount p-3">{formatRupiah(order.amount)}</td>
                <td className="p-3">
                  <StatusBadge map={ORDER_STATUS} value={order.status} />
                </td>
                <td className="p-3">
                  {payment ? (
                    <div className="grid gap-1">
                      <StatusBadge map={PAYMENT_STATUS} value={payment.status} />
                      <span className="mono text-muted">
                        {payment.mode}
                        {payment.channel && ` · ${payment.channel}`}
                      </span>
                    </div>
                  ) : (
                    '–'
                  )}
                </td>
                <td className="p-3">
                  <time className="mono text-muted" dateTime={order.created_at}>
                    {formatDate(order.created_at)}
                  </time>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function WithdrawalForm({ decision, busy, onCancel, onConfirm }) {
  const paid = decision === 'paid'

  return (
    <form
      autoComplete="off"
      className="grid max-w-xl gap-3 border-t border-dashed pt-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (!busy) onConfirm(new FormData(event.currentTarget).get('note'))
      }}
    >
      <Field label={paid ? 'Catatan transfer (opsional)' : 'Alasan penolakan'} htmlFor="admin-withdrawal-note">
        <Textarea
          id="admin-withdrawal-note"
          name="note"
          placeholder={paid ? 'Misal: nomor referensi transfer…' : undefined}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={Boolean(busy)}>
          {paid ? 'Konfirmasi transfer' : 'Konfirmasi penolakan'}
        </Button>
        <Button variant="outline" disabled={Boolean(busy)} onClick={onCancel}>
          Batal
        </Button>
      </div>
    </form>
  )
}

// Cocokkan nama pemilik rekening dengan nama sesuai KTP hasil verifikasi identitas.
function IdentityCheck({ artist, accountName }) {
  const v = Array.isArray(artist?.artist_verifications) ? artist.artist_verifications[0] : artist?.artist_verifications
  if (!artist?.identity_verified_at || !v?.verified_name) {
    return <p className="text-sm text-muted">Identitas: belum terverifikasi</p>
  }
  const match = normalizeName(v.verified_name) === normalizeName(accountName)
  return (
    <p className={`text-sm ${match ? 'text-body' : 'font-semibold'}`}>
      Nama KTP: {v.verified_name} ·{' '}
      {match ? 'cocok dengan rekening' : 'TIDAK cocok dengan rekening, periksa sebelum transfer'}
    </p>
  )
}

function Withdrawals({ items, reload }) {
  const [selection, setSelection] = useState(null)
  const [act, busy, error, setError] = useAction()

  function select(id, decision) {
    setError('')
    setSelection({ id, decision })
  }

  function confirm(note) {
    act(selection.id, async () => {
      await processWithdrawal(selection.id, selection.decision, note)
      setSelection(null)
      await reload()
    })
  }

  if (!items.length) return <Card>Belum ada penarikan.</Card>
  return (
    <div className="grid gap-3">
      {items.map((item) => (
        <Card key={item.id} className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="amount text-xl">{formatRupiah(item.amount)}</p>
              <p className="font-bold">{item.artist?.display_name}</p>
              <p className="text-sm text-body">
                {item.bank_name} {item.account_number} a.n. {item.account_name}
              </p>
              <IdentityCheck artist={item.artist} accountName={item.account_name} />
              <time className="mono text-muted" dateTime={item.created_at}>
                {formatDate(item.created_at)}
              </time>
            </div>
            <StatusBadge map={WITHDRAWAL_STATUS} value={item.status} />
          </div>
          {item.status === 'requested' &&
            (selection?.id === item.id ? (
              <>
                {error && <Alert>{error}</Alert>}
                <WithdrawalForm
                  key={selection.decision}
                  decision={selection.decision}
                  busy={busy}
                  onCancel={() => setSelection(null)}
                  onConfirm={confirm}
                />
              </>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button disabled={Boolean(busy)} onClick={() => select(item.id, 'paid')}>
                  Tandai sudah ditransfer
                </Button>
                <Button disabled={Boolean(busy)} variant="outline" onClick={() => select(item.id, 'rejected')}>
                  Tolak
                </Button>
              </div>
            ))}
        </Card>
      ))}
    </div>
  )
}

function ComplaintItem({ item, reload }) {
  const [status, setStatus] = useState(item.status)
  const [note, setNote] = useState(item.admin_note ?? '')
  const [act, busy, error] = useAction()
  const save = () =>
    act('save', async () => {
      await updateComplaint(item.id, { status, adminNote: note })
      await reload()
    })

  return (
    <Card className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold">{item.subject}</p>
          <p className="text-sm text-body">
            {COMPLAINT_CATEGORY[item.category]} · {item.reporter?.display_name ?? 'Pengguna'}
            {item.order_code && ` · pesanan ${item.order_code}`}
            {item.service && ` · jasa "${item.service.title}"`}
          </p>
          <time className="mono text-muted" dateTime={item.created_at}>
            {formatDate(item.created_at)}
          </time>
        </div>
        <StatusBadge map={COMPLAINT_STATUS} value={item.status} />
      </div>
      <p className="whitespace-pre-line text-body">{item.message}</p>
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-3 sm:grid-cols-[180px_minmax(0,1fr)]">
        <Field label="Status" htmlFor={`cs-${item.id}`}>
          <Select id={`cs-${item.id}`} value={status} onChange={(e) => setStatus(e.target.value)}>
            {Object.entries(COMPLAINT_STATUS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Tanggapan untuk pelapor" htmlFor={`cn-${item.id}`}>
          <Textarea id={`cn-${item.id}`} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
      <Button variant="outline" loading={busy === 'save'} onClick={save} className="self-start">
        Simpan
      </Button>
    </Card>
  )
}

function Complaints({ items, reload }) {
  if (!items.length) return <Card>Belum ada pengaduan.</Card>
  return (
    <div className="grid gap-3">
      {items.map((item) => (
        <ComplaintItem key={`${item.id}-${item.updated_at}`} item={item} reload={reload} />
      ))}
    </div>
  )
}

function PaymentEvents({ items }) {
  if (!items.length) return <Card>Belum ada log pembayaran.</Card>
  return (
    <div className="landing-faq border-x">
      {items.map((event) => (
        <details key={event.id}>
          <summary>
            <span className="min-w-0">
              <span className="mono block">
                {event.source} · {event.invoice_number ?? '–'}
              </span>
              <time className="block text-sm text-muted" dateTime={event.created_at}>
                {formatDate(event.created_at)}
              </time>
            </span>
          </summary>
          {event.signature_valid !== null && <p>Tanda tangan {event.signature_valid ? 'valid' : 'tidak valid'}</p>}
          <pre
            className="m-3 max-h-48 overflow-auto bg-panel p-3 text-xs"
            tabIndex={0}
            aria-label="Isi notifikasi pembayaran"
          >
            <code>{JSON.stringify(event.body, null, 2)}</code>
          </pre>
        </details>
      ))}
    </div>
  )
}

export default function Admin() {
  const [section, setSection] = useState('orders')
  const { data, error, reload } = useAsync(async () => {
    const [orders, withdrawals, events, complaints] = await Promise.all([
      listAllOrders(),
      listAllWithdrawals(),
      listPaymentEvents(),
      listAllComplaints(),
    ])
    return { orders, withdrawals, events, complaints }
  }, [])

  if (!data) return error ? <Alert>{error.message}</Alert> : <Loading />

  // TODO(api): butuh total nilai transaksi dan komisi dari server untuk ringkasan nominal.
  const metrics = [
    ['Pesanan terbaru', data.orders.length],
    ['Pesanan selesai', data.orders.filter((order) => order.status === 'completed').length],
    ['Penarikan menunggu', data.withdrawals.filter((item) => item.status === 'requested').length],
    ['Pengaduan baru', data.complaints.filter((item) => item.status === 'baru').length],
  ]

  return (
    <>
      <PageHeader title="Admin" subtitle="Pantau transaksi, proses penarikan artist, dan cek log DOKU." />
      {error && <Alert>{error.message}</Alert>}
      <dl className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map(([label, value]) => (
          <div key={label} className="surface p-4">
            <dt className="mono text-muted">{label}</dt>
            <dd className="amount mt-1 text-3xl">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Bagian Admin">
        {sections.map(([id, label]) => (
          <ChipButton key={id} onClick={() => setSection(id)} aria-pressed={section === id}>
            {label}
          </ChipButton>
        ))}
      </div>
      {section === 'orders' && <OrdersTable orders={data.orders} />}
      <div hidden={section !== 'withdrawals'}>
        <Withdrawals items={data.withdrawals} reload={reload} />
      </div>
      {section === 'complaints' && <Complaints items={data.complaints} reload={reload} />}
      {section === 'events' && <PaymentEvents items={data.events} />}
    </>
  )
}
