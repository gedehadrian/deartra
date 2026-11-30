import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getMyVerification, refreshVerification, startVerification } from '../api/kyc.js'
import { getAppConfig } from '../api/payments.js'
import {
  listMyServices,
  MAX_SERVICE_IMAGES,
  saveService,
  serviceImageUrl,
  uploadServiceImage,
} from '../api/services.js'
import { getBalance, listWithdrawals, requestWithdrawal } from '../api/wallet.js'
import { updateProfile } from '../api/auth.js'
import { useAuth } from '../hooks/useAuth.jsx'
import { useAction, useAsync } from '../hooks/useAsync.js'
import {
  CATEGORIES,
  MIN_SERVICE_PRICE,
  MIN_WITHDRAWAL,
  PLATFORM_FEE_PERCENT,
  KYC_STATUS,
  WITHDRAWAL_STATUS,
} from '../lib/constants.js'
import { formatDate, formatRupiah } from '../lib/format.js'
import {
  Alert,
  Button,
  Card,
  Field,
  Input,
  Loading,
  PageHeader,
  Select,
  StatusBadge,
  Textarea,
} from '../components/ui.jsx'

const emptyService = {
  title: '',
  description: '',
  category: CATEGORIES[0],
  price: '',
  delivery_days: 7,
  revisions: 2,
  is_active: true,
  image_paths: [],
}

export default function Studio() {
  const { user, profile, refreshProfile } = useAuth()
  const [editing, setEditing] = useState(null)
  const {
    data,
    error: loadError,
    reload,
  } = useAsync(async () => {
    const [services, balance, withdrawals] = await Promise.all([
      listMyServices(user.id),
      getBalance(user.id),
      listWithdrawals(user.id),
    ])
    return { services, balance, withdrawals }
  }, [user.id])

  if (loadError) return <Alert>{loadError.message}</Alert>
  if (!data) return <Loading />
  const { services, balance, withdrawals } = data
  const load = reload

  return (
    <>
      <PageHeader
        title="Studio"
        section="Artist"
        subtitle="Kelola jasa, pantau saldo, dan tarik penghasilanmu."
        action={!editing && <Button onClick={() => setEditing(emptyService)}>+ Jasa baru</Button>}
      />

      {profile?.role === 'artist' && <KycCard artistId={user.id} />}

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Saldo ditahan" value={balance.pending} hint="Order dibayar, menunggu persetujuan klien" />
        <Stat label="Bisa ditarik" value={balance.available} hint="Sudah disetujui klien" accent />
        <Stat label="Sudah ditransfer" value={balance.paid_out} hint="Total penarikan yang dibayar" />
      </div>

      {editing && (
        <ServiceForm
          initial={editing}
          artistId={user.id}
          onDone={async () => {
            setEditing(null)
            await load()
          }}
          onCancel={() => setEditing(null)}
        />
      )}

      <section className="mb-10">
        <h2 className="mb-4 font-display text-xl font-bold">Jasa kamu</h2>
        {services.length === 0 ? (
          <Card>
            <p className="text-body">Belum ada jasa. Buat jasa pertamamu supaya muncul di katalog.</p>
          </Card>
        ) : (
          <ul className="flex flex-col gap-3">
            {services.map((s) => (
              <li key={s.id} className="flex flex-col gap-3 surface p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-display text-lg font-bold">{s.title}</p>
                  <p className="text-sm text-muted">
                    {s.category} · {formatRupiah(s.price)} · {s.delivery_days} hari · {s.revisions}× revisi
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-semibold ${s.is_active ? 'text-ink' : 'text-muted'}`}>
                    {s.is_active ? 'Aktif' : 'Nonaktif'}
                  </span>
                  <Button variant="outline" onClick={() => setEditing(s)}>
                    Ubah
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <WithdrawForm available={balance.available} onDone={load} />
        <Card>
          <h2 className="mb-3 font-display text-lg font-bold">Riwayat penarikan</h2>
          {withdrawals.length === 0 ? (
            <p className="text-body">Belum ada penarikan.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {withdrawals.map((w) => (
                <li key={w.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="amount">{formatRupiah(w.amount)}</p>
                    <p className="text-muted">
                      {w.bank_name} · {formatDate(w.created_at)}
                    </p>
                    {w.admin_note && <p className="text-muted">{w.admin_note}</p>}
                  </div>
                  <StatusBadge map={WITHDRAWAL_STATUS} value={w.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <ProfileForm profile={profile} onSaved={refreshProfile} />
    </>
  )
}

function Stat({ label, value, hint, accent }) {
  return (
    <Card className={accent ? 'balance-active' : ''}>
      <p className="mono text-muted">{label}</p>
      <p className="amount mt-2 text-2xl sm:text-3xl">{formatRupiah(value)}</p>
      <p className="mt-1 text-[13px] text-muted">{hint}</p>
    </Card>
  )
}

function ServiceImages({ artistId, paths, onChange }) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const room = MAX_SERVICE_IMAGES - paths.length

  async function add(event) {
    const files = [...(event.target.files ?? [])].slice(0, room)
    event.target.value = ''
    if (!files.length) return
    setError('')
    setUploading(true)
    try {
      const added = []
      for (const file of files) added.push(await uploadServiceImage(artistId, file))
      onChange([...paths, ...added])
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="grid gap-3">
      <p className="text-sm font-semibold">Gambar contoh karya (maks. {MAX_SERVICE_IMAGES})</p>
      <p className="text-sm text-body">
        Gambar pertama jadi sampul di katalog. Pakai karyamu sendiri; jiplakan dan konten dewasa akan diturunkan.
      </p>
      {error && <Alert>{error}</Alert>}
      {paths.length > 0 && (
        <ul className="grid grid-cols-3 gap-3">
          {paths.map((path, i) => (
            <li key={path} className="grid gap-1">
              <img
                src={serviceImageUrl(path)}
                alt={`Gambar contoh ${i + 1}`}
                className="aspect-[16/10] w-full border object-cover"
              />
              <button
                type="button"
                className="mono inline-flex min-h-11 items-center text-sm underline underline-offset-4"
                onClick={() => onChange(paths.filter((p) => p !== path))}
              >
                {i === 0 ? 'Hapus sampul' : 'Hapus'}
              </button>
            </li>
          ))}
        </ul>
      )}
      {room > 0 && (
        <Field label={uploading ? 'Mengunggah…' : 'Tambah gambar'} hint="JPG, PNG, atau WEBP." htmlFor="service-images">
          <Input
            id="service-images"
            name="service-images"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={uploading}
            onChange={add}
          />
        </Field>
      )}
    </div>
  )
}

function ServiceForm({ initial, artistId, onDone, onCancel }) {
  const [form, setForm] = useState(() => ({
    ...initial,
    image_paths: initial.image_paths ?? [],
    original_image_paths: initial.image_paths ?? [],
  }))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  async function save(e) {
    e.preventDefault()
    setError('')
    if (Number(form.price) < MIN_SERVICE_PRICE) return setError(`Harga minimal ${formatRupiah(MIN_SERVICE_PRICE)}.`)
    setSaving(true)
    try {
      await saveService(artistId, form)
      onDone()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="mb-8">
      <h2 className="mb-4 font-display text-xl font-bold">{form.id ? 'Ubah jasa' : 'Jasa baru'}</h2>
      <form onSubmit={save} autoComplete="off" className="grid gap-4 sm:grid-cols-2">
        {error && (
          <div className="sm:col-span-2">
            <Alert>{error}</Alert>
          </div>
        )}
        <div className="sm:col-span-2">
          <Field label="Judul jasa" htmlFor="title">
            <Input
              id="title"
              name="title"
              required
              minLength={3}
              maxLength={80}
              value={form.title}
              onChange={set('title')}
              placeholder="Contoh: Ilustrasi karakter full body"
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field
            label="Deskripsi"
            hint="Jelaskan yang didapat klien, format file, dan batasan (tanpa konten dewasa)."
            htmlFor="description"
          >
            <Textarea
              id="description"
              name="description"
              required
              minLength={10}
              maxLength={2000}
              value={form.description}
              onChange={set('description')}
            />
          </Field>
        </div>
        <Field label="Kategori" htmlFor="category">
          <Select id="category" name="category" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Field label="Harga (Rp)" hint={'Komisi DeArtra ' + PLATFORM_FEE_PERCENT + '%.'} htmlFor="price">
          <Input
            id="price"
            name="price"
            prefix="Rp"
            type="number"
            min={MIN_SERVICE_PRICE}
            step={1000}
            required
            value={form.price}
            onChange={set('price')}
          />
        </Field>
        <Field label="Lama pengerjaan (hari)" htmlFor="delivery_days">
          <Input
            id="delivery_days"
            name="delivery_days"
            type="number"
            min={1}
            max={60}
            required
            value={form.delivery_days}
            onChange={set('delivery_days')}
          />
        </Field>
        <Field label="Jumlah revisi" htmlFor="revisions">
          <Input
            id="revisions"
            name="revisions"
            type="number"
            min={0}
            max={10}
            required
            value={form.revisions}
            onChange={set('revisions')}
          />
        </Field>
        <div className="sm:col-span-2">
          <ServiceImages
            artistId={artistId}
            paths={form.image_paths}
            onChange={(image_paths) => setForm((f) => ({ ...f, image_paths }))}
          />
        </div>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={form.is_active} onChange={set('is_active')} />
          Tampilkan di katalog (menerima order)
        </label>
        <div className="flex gap-3 sm:col-span-2">
          <Button type="submit" loading={saving}>
            Simpan
          </Button>
          <Button type="button" variant="outline" onClick={onCancel}>
            Batal
          </Button>
        </div>
      </form>
    </Card>
  )
}

function KycCard({ artistId }) {
  const [params, setParams] = useSearchParams()
  const { data: verification, reload } = useAsync(() => getMyVerification(artistId), [artistId])
  const { data: config } = useAsync(() => getAppConfig().catch(() => null), [])
  const [act, busy, error] = useAction()
  const returned = params.get('kyc') === 'selesai'

  // Kembali dari halaman Didit: tanyakan hasil terbaru (webhook bisa datang beberapa detik kemudian).
  useEffect(() => {
    if (!returned) return
    refreshVerification()
      .catch(() => {})
      .finally(() => {
        reload()
        setParams({}, { replace: true })
      })
  }, [returned, reload, setParams])

  const status = verification?.status ?? 'not_started'
  const required = config?.kyc_required
  if (status === 'approved') {
    return (
      <Card className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold">Identitas terverifikasi</h2>
          <p className="text-sm text-body">
            Atas nama {verification.verified_name ?? 'sesuai dokumen'}. Tarik dana hanya ke rekening atas nama ini.
          </p>
        </div>
        <StatusBadge map={KYC_STATUS} value={status} />
      </Card>
    )
  }

  return (
    <Card className="mb-6 grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Verifikasi identitas</h2>
        <StatusBadge map={KYC_STATUS} value={status} />
      </div>
      <p className="text-sm text-body">
        {required
          ? 'Wajib sebelum jasamu bisa dipesan dan sebelum menarik dana.'
          : 'Segera diwajibkan sebelum jasamu bisa dipesan dan sebelum menarik dana.'}{' '}
        Siapkan e-KTP dan kamera. Foto KTP dan selfie diproses oleh Didit; DeArtra hanya menyimpan status dan nama
        sesuai KTP.
      </p>
      {status === 'in_review' && (
        <Alert tone="amber">Hasilmu sedang ditinjau. Biasanya selesai dalam 1 × 24 jam.</Alert>
      )}
      {status === 'declined' && (
        <Alert>Verifikasi ditolak. Coba lagi dengan foto KTP yang jelas dan wajah tidak tertutup.</Alert>
      )}
      {error && <Alert>{error}</Alert>}
      {status !== 'in_review' && (
        <div className="flex flex-wrap gap-3">
          <Button loading={busy === 'start'} onClick={() => act('start', startVerification)}>
            {status === 'not_started' ? 'Mulai verifikasi' : 'Verifikasi ulang'}
          </Button>
          {status === 'in_progress' && (
            <Button
              variant="outline"
              loading={busy === 'refresh'}
              onClick={() =>
                act('refresh', async () => {
                  await refreshVerification()
                  await reload()
                })
              }
            >
              Cek hasil
            </Button>
          )}
        </div>
      )}
    </Card>
  )
}

function WithdrawForm({ available, onDone }) {
  const { mfa } = useAuth()
  const verified = mfa.current === 'aal2'
  const [form, setForm] = useState({ amount: '', bankName: '', accountNumber: '', accountName: '' })
  const [act, busy, error] = useAction()
  const [ok, setOk] = useState('')
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  function submit(event) {
    event.preventDefault()
    if (busy) return
    setOk('')
    act('withdraw', async () => {
      await requestWithdrawal(form)
      setOk('Permintaan penarikan dikirim. Admin akan mentransfer ke rekeningmu.')
      setForm((values) => ({ ...values, amount: '' }))
      await onDone()
    })
  }

  return (
    <Card>
      <h2 className="mb-1 font-display text-lg font-bold">Tarik saldo</h2>
      <p className="mb-4 text-sm text-muted">
        Bisa ditarik: {formatRupiah(available)} · minimal {formatRupiah(MIN_WITHDRAWAL)}
      </p>
      {!verified && (
        <div className="mb-4">
          <Alert tone="amber">
            Penarikan dana wajib verifikasi dua langkah.{' '}
            <Link to="/pengaturan#keamanan" className="underline underline-offset-4">
              Aktifkan autentikator di Pengaturan
            </Link>
            .
          </Alert>
        </div>
      )}
      <form onSubmit={submit} autoComplete="off" className="flex flex-col gap-3">
        {error && <Alert>{error}</Alert>}
        {ok && <Alert tone="green">{ok}</Alert>}
        <Field label="Jumlah (Rp)" htmlFor="w-amount">
          <Input
            id="w-amount"
            name="w-amount"
            prefix="Rp"
            type="number"
            min={MIN_WITHDRAWAL}
            max={available || undefined}
            required
            value={form.amount}
            onChange={set('amount')}
          />
        </Field>
        <Field label="Bank / e-wallet" htmlFor="w-bank">
          <Input
            id="w-bank"
            name="w-bank"
            required
            placeholder="Misal: BCA…"
            value={form.bankName}
            onChange={set('bankName')}
          />
        </Field>
        <Field label="Nomor rekening" htmlFor="w-number">
          <Input
            id="w-number"
            name="w-number"
            inputMode="numeric"
            spellCheck={false}
            required
            value={form.accountNumber}
            onChange={set('accountNumber')}
          />
        </Field>
        <Field label="Nama pemilik rekening" htmlFor="w-name">
          <Input id="w-name" name="w-name" required value={form.accountName} onChange={set('accountName')} />
        </Field>
        <Button type="submit" loading={busy === 'withdraw'} disabled={!verified || available < MIN_WITHDRAWAL}>
          Ajukan penarikan
        </Button>
      </form>
    </Card>
  )
}

function ProfileForm({ profile, onSaved }) {
  const [name, setName] = useState(profile?.display_name ?? '')
  const [bio, setBio] = useState(profile?.bio ?? '')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await updateProfile(profile.id, { displayName: name, bio })
      setMsg('Profil disimpan.')
      onSaved()
    } catch (err) {
      setMsg(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="mt-6">
      <h2 className="mb-4 font-display text-lg font-bold">Profil artist</h2>
      <form onSubmit={save} autoComplete="off" className="flex flex-col gap-3">
        {msg && <Alert tone={msg === 'Profil disimpan.' ? 'green' : 'red'}>{msg}</Alert>}
        <Field label="Nama artist" htmlFor="p-name">
          <Input
            id="p-name"
            name="p-name"
            required
            minLength={2}
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label="Bio" hint="Gaya gambar, pengalaman, link portofolio." htmlFor="p-bio">
          <Textarea id="p-bio" name="p-bio" maxLength={500} value={bio} onChange={(e) => setBio(e.target.value)} />
        </Field>
        <Button type="submit" loading={busy} className="self-start">
          Simpan profil
        </Button>
      </form>
    </Card>
  )
}
