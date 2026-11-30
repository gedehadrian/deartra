// Bantuan & pengaduan: kanal pengaduan konsumen (PP 80/2019) dan pelaporan konten (Permenkominfo 5/2020).
import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { createComplaint, listMyComplaints } from '../api/support.js'
import { useAuth } from '../hooks/useAuth.jsx'
import { useAction, useAsync } from '../hooks/useAsync.js'
import { COMPLAINT_CATEGORY, COMPLAINT_STATUS, CONTACT } from '../lib/constants.js'
import { formatDate } from '../lib/format.js'
import {
  Alert,
  Button,
  Card,
  Field,
  Input,
  LinkButton,
  PageHeader,
  Select,
  StatusBadge,
  Textarea,
} from '../components/ui.jsx'

function ComplaintForm({ user, onSent }) {
  const [params] = useSearchParams()
  const initialCategory = COMPLAINT_CATEGORY[params.get('kategori')] ? params.get('kategori') : 'transaksi'
  const serviceId = params.get('jasa')
  const [form, setForm] = useState({
    category: initialCategory,
    orderCode: params.get('pesanan') ?? '',
    subject: serviceId ? 'Laporan jasa' : '',
    message: '',
  })
  const [sent, setSent] = useState(false)
  const [act, busy, error, setError] = useAction()
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    if (form.subject.trim().length < 5) return setError('Judul minimal 5 karakter.')
    if (form.message.trim().length < 20) return setError('Ceritakan masalahnya minimal 20 karakter.')
    act('send', async () => {
      await createComplaint({ userId: user.id, serviceId, ...form })
      setSent(true)
      setForm((f) => ({ ...f, subject: '', message: '' }))
      onSent()
    })
  }

  return (
    <Card>
      <h2 className="mb-4 text-xl font-bold">Kirim pengaduan atau laporan</h2>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {error && <Alert>{error}</Alert>}
        {sent && (
          <Alert tone="green">Terkirim. Kami tanggapi paling lambat 1 × 24 jam; statusnya bisa dilihat di bawah.</Alert>
        )}
        {serviceId && (
          <Alert tone="amber">
            Kamu melaporkan sebuah jasa. Jelaskan apa yang melanggar: konten dewasa, jiplakan, penipuan, ajakan
            transaksi di luar DeArtra, atau lainnya.
          </Alert>
        )}
        <Field label="Kategori" htmlFor="c-category">
          <Select id="c-category" value={form.category} onChange={set('category')}>
            {Object.entries(COMPLAINT_CATEGORY).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Kode pesanan (opsional)" hint="Contoh: DA261129KZ4N" htmlFor="c-order">
          <Input id="c-order" maxLength={40} value={form.orderCode} onChange={set('orderCode')} />
        </Field>
        <Field label="Judul" htmlFor="c-subject">
          <Input id="c-subject" required minLength={5} maxLength={120} value={form.subject} onChange={set('subject')} />
        </Field>
        <Field label="Ceritakan masalahnya" hint="Minimal 20 karakter. Jangan tulis kata sandi." htmlFor="c-message">
          <Textarea
            id="c-message"
            required
            minLength={20}
            maxLength={3000}
            value={form.message}
            onChange={set('message')}
          />
        </Field>
        <Button type="submit" loading={busy === 'send'} className="self-start">
          Kirim
        </Button>
      </form>
    </Card>
  )
}

function MyComplaints({ items }) {
  if (!items?.length) return null
  return (
    <Card>
      <h2 className="mb-4 text-xl font-bold">Pengaduan saya</h2>
      <ul className="grid gap-4">
        {items.map((c) => (
          <li key={c.id} className="grid gap-1 border-b pb-3 last:border-b-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{c.subject}</span>
              <StatusBadge map={COMPLAINT_STATUS} value={c.status} />
            </div>
            <span className="text-sm text-muted">
              {COMPLAINT_CATEGORY[c.category]} · {formatDate(c.created_at)}
            </span>
            {c.admin_note && <p className="text-sm">Tanggapan DeArtra: {c.admin_note}</p>}
          </li>
        ))}
      </ul>
    </Card>
  )
}

export default function Help() {
  const { user } = useAuth()
  const location = useLocation()
  const { data: mine, reload } = useAsync(() => (user ? listMyComplaints(user.id) : Promise.resolve([])), [user?.id])

  return (
    <>
      <PageHeader
        title="Bantuan & pengaduan"
        subtitle="Masalah pesanan, laporan jasa yang melanggar, atau permintaan soal data pribadimu."
      />
      <div className="grid max-w-2xl gap-6">
        <Card>
          <h2 className="mb-3 text-xl font-bold">Kontak resmi</h2>
          <ul className="grid gap-2 text-body">
            <li>
              Pengaduan pesanan dan pembayaran: <a href={`mailto:${CONTACT.support}`}>{CONTACT.support}</a>
            </li>
            <li>
              Data pribadi (akses, perbaikan, hapus akun): <a href={`mailto:${CONTACT.privacy}`}>{CONTACT.privacy}</a>
            </li>
            <li>
              Laporan celah keamanan: <a href={`mailto:${CONTACT.security}`}>{CONTACT.security}</a>
            </li>
          </ul>
          <p className="mt-3 text-sm text-body">
            Konten terlarang diturunkan paling lambat 1 × 24 jam sejak laporan diterima, atau 4 jam untuk konten
            mendesak. Aturannya ada di <Link to="/syarat#konten">Kebijakan Konten</Link>.
          </p>
        </Card>
        {user ? (
          <>
            <ComplaintForm user={user} onSent={reload} />
            <MyComplaints items={mine} />
          </>
        ) : (
          <Card>
            <p className="mb-4 text-body">Masuk dulu supaya pengaduanmu tercatat dan statusnya bisa dipantau.</p>
            <LinkButton to={`/masuk?next=${encodeURIComponent(location.pathname + location.search)}`}>Masuk</LinkButton>
          </Card>
        )}
      </div>
    </>
  )
}
