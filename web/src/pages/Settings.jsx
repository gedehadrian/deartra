// Pengaturan akun untuk semua peran: profil, email, kata sandi, persetujuan, dan hak atas data.
import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { listMyConsents, updateEmail, updatePassword, updateProfile } from '../api/auth.js'
import { db } from '../api/client.js'
import { removeTotp } from '../api/mfa.js'
import { MfaSetup } from '../components/Mfa.jsx'
import { useAuth } from '../hooks/useAuth.jsx'
import { useAction, useAsync } from '../hooks/useAsync.js'
import { CONTACT, LEGAL_VERSION } from '../lib/constants.js'
import { formatDate } from '../lib/format.js'
import { Alert, Button, Card, Field, Input, PageHeader, Textarea } from '../components/ui.jsx'

const DOC_LABEL = { terms: 'Syarat & Ketentuan', privacy: 'Kebijakan Privasi', age_18: 'Usia minimal 18 tahun' }

function ProfileSection({ profile, onSaved }) {
  const [name, setName] = useState(profile.display_name ?? '')
  const [bio, setBio] = useState(profile.bio ?? '')
  const [done, setDone] = useState(false)
  const [act, busy, error] = useAction()
  const isArtist = profile.role === 'artist'

  const save = (e) => {
    e.preventDefault()
    setDone(false)
    act('profile', async () => {
      await updateProfile(profile.id, { displayName: name, bio: isArtist ? bio : profile.bio })
      await onSaved()
      setDone(true)
    })
  }

  return (
    <Card>
      <h2 className="mb-4 text-xl font-bold">Profil</h2>
      <form onSubmit={save} className="flex flex-col gap-4">
        {error && <Alert>{error}</Alert>}
        {done && <Alert tone="green">Profil disimpan.</Alert>}
        <Field label={isArtist ? 'Nama artist' : 'Nama tampilan'} htmlFor="s-name">
          <Input
            id="s-name"
            required
            minLength={2}
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        {isArtist && (
          <Field label="Bio" hint="Gaya gambar, pengalaman, link portofolio." htmlFor="s-bio">
            <Textarea id="s-bio" maxLength={500} value={bio} onChange={(e) => setBio(e.target.value)} />
          </Field>
        )}
        <Button type="submit" loading={busy === 'profile'} className="self-start">
          Simpan profil
        </Button>
      </form>
    </Card>
  )
}

function EmailSection({ user }) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [act, busy, error] = useAction()

  const save = (e) => {
    e.preventDefault()
    act('email', async () => {
      await updateEmail(email)
      setSent(true)
    })
  }

  return (
    <Card>
      <h2 className="mb-1 text-xl font-bold">Email</h2>
      <p className="mb-4 text-sm text-body">Saat ini: {user.email}</p>
      <form onSubmit={save} className="flex flex-col gap-4">
        {error && <Alert>{error}</Alert>}
        {sent && (
          <Alert tone="green">Tautan konfirmasi dikirim. Email baru aktif setelah tautan di email diklik.</Alert>
        )}
        <Field label="Email baru" htmlFor="s-email">
          <Input
            id="s-email"
            type="email"
            spellCheck={false}
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Button type="submit" variant="outline" loading={busy === 'email'} className="self-start">
          Ganti email
        </Button>
      </form>
    </Card>
  )
}

function PasswordSection({ justReset }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [done, setDone] = useState(false)
  const [act, busy, error, setError] = useAction()

  const save = (e) => {
    e.preventDefault()
    setDone(false)
    if (password.length < 8) return setError('Kata sandi minimal 8 karakter.')
    if (password !== confirm) return setError('Konfirmasi kata sandi tidak sama.')
    act('password', async () => {
      await updatePassword(password)
      setPassword('')
      setConfirm('')
      setDone(true)
    })
  }

  return (
    <Card>
      <h2 className="mb-4 text-xl font-bold">Kata sandi</h2>
      <form onSubmit={save} className="flex flex-col gap-4">
        {justReset && <Alert tone="green">Kata sandi baru sudah disimpan.</Alert>}
        {error && <Alert>{error}</Alert>}
        {done && <Alert tone="green">Kata sandi diganti.</Alert>}
        <Field label="Kata sandi baru" hint="Minimal 8 karakter." htmlFor="s-pass">
          <Input
            id="s-pass"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Field label="Ulangi kata sandi baru" htmlFor="s-pass2">
          <Input
            id="s-pass2"
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </Field>
        <Button type="submit" variant="outline" loading={busy === 'password'} className="self-start">
          Ganti kata sandi
        </Button>
      </form>
    </Card>
  )
}

function SecuritySection({ profile }) {
  const { mfa, refreshMfa } = useAuth()
  const [confirmOff, setConfirmOff] = useState(false)
  const [act, busy, error] = useAction()
  const factor = mfa.factors[0]
  const isAdmin = profile.role === 'admin'

  const turnOff = () =>
    act('off', async () => {
      await removeTotp(factor.id)
      await refreshMfa()
      setConfirmOff(false)
    })

  return (
    <Card id="keamanan">
      <h2 className="mb-1 text-xl font-bold">Verifikasi dua langkah</h2>
      <p className="mb-4 text-sm text-body">
        Setelah aktif, setiap kali masuk kamu diminta kode 6 angka dari aplikasi autentikator.
        {profile.role === 'artist' && ' Wajib untuk menarik saldo.'}
        {isAdmin && ' Wajib untuk akun admin.'}
      </p>
      {error && <Alert>{error}</Alert>}
      {factor ? (
        <div className="flex flex-col gap-3">
          <Alert tone="green">Aktif sejak {formatDate(factor.created_at)}.</Alert>
          {!confirmOff ? (
            <Button variant="outline" className="self-start" onClick={() => setConfirmOff(true)}>
              Nonaktifkan
            </Button>
          ) : (
            <div className="border-t border-dashed pt-3">
              <p className="mb-3 text-sm">
                {isAdmin
                  ? 'Tanpa autentikator, hak admin tidak berlaku sampai kamu mengaktifkannya lagi. Lanjutkan?'
                  : profile.role === 'artist'
                    ? 'Tanpa autentikator, kamu tidak bisa menarik saldo. Lanjutkan?'
                    : 'Akunmu hanya dilindungi kata sandi. Lanjutkan?'}
              </p>
              <div className="flex flex-wrap gap-3">
                <Button variant="danger" loading={busy === 'off'} onClick={turnOff}>
                  Ya, nonaktifkan
                </Button>
                <Button variant="outline" onClick={() => setConfirmOff(false)}>
                  Batal
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <MfaSetup />
      )}
    </Card>
  )
}

function ConsentSection({ user }) {
  const { data: consents, reload } = useAsync(() => listMyConsents(), [user.id])
  const [act, busy, error] = useAction()
  const hasCurrent = consents?.some((c) => c.document === 'terms' && c.version === LEGAL_VERSION)

  // Untuk akun lama yang dibuat sebelum pencatatan persetujuan ada.
  const accept = () =>
    act('consent', async () => {
      const rows = ['terms', 'privacy', 'age_18'].map((document) => ({
        user_id: user.id,
        document,
        version: LEGAL_VERSION,
      }))
      const { error: err } = await db().from('user_consents').upsert(rows, {
        onConflict: 'user_id,document,version',
        ignoreDuplicates: true,
      })
      if (err) throw err
      await reload()
    })

  return (
    <Card>
      <h2 className="mb-1 text-xl font-bold">Data dan privasi</h2>
      <p className="mb-4 text-sm text-body">
        Baca{' '}
        <Link to="/privasi" className="underline underline-offset-4">
          Kebijakan Privasi
        </Link>{' '}
        dan{' '}
        <Link to="/syarat" className="underline underline-offset-4">
          Syarat &amp; Ketentuan
        </Link>
        .
      </p>
      {error && <Alert>{error}</Alert>}
      {consents?.length ? (
        <ul className="mb-4 grid gap-1 text-sm">
          {consents.map((c) => (
            <li key={`${c.document}-${c.version}`}>
              {DOC_LABEL[c.document] ?? c.document} · versi {c.version} · {formatDate(c.accepted_at)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-4 text-sm text-body">Belum ada catatan persetujuan untuk akun ini.</p>
      )}
      {consents && !hasCurrent && (
        <div className="mb-4">
          <Button variant="outline" loading={busy === 'consent'} onClick={accept}>
            Saya berusia 18+ dan menyetujui versi {LEGAL_VERSION}
          </Button>
        </div>
      )}
      <p className="text-sm text-body">
        Minta salinan data, perbaikan data, atau penghapusan akun lewat{' '}
        <Link to="/bantuan?kategori=data_pribadi" className="underline underline-offset-4">
          halaman Bantuan
        </Link>{' '}
        atau email {CONTACT.privacy}.
      </p>
    </Card>
  )
}

export default function Settings() {
  const { user, profile, refreshProfile } = useAuth()
  const [params] = useSearchParams()
  const { hash } = useLocation()

  // Tautan seperti /pengaturan#keamanan langsung menggulir ke bagiannya.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' })
  }, [hash])

  return (
    <>
      <PageHeader
        title="Pengaturan"
        subtitle="Kelola profil, email, kata sandi, verifikasi dua langkah, dan data pribadimu."
      />
      <div className="grid max-w-2xl gap-6">
        <ProfileSection profile={profile} onSaved={refreshProfile} />
        <EmailSection user={user} />
        <PasswordSection justReset={params.get('sandi') === 'baru'} />
        <SecuritySection profile={profile} />
        <ConsentSection user={user} />
      </div>
    </>
  )
}
