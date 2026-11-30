// Komponen verifikasi dua langkah: pendaftaran autentikator dan isian kode 6 digit.
import { useState } from 'react'
import { startTotpEnroll, verifyTotp } from '../api/mfa.js'
import { useAuth } from '../hooks/useAuth.jsx'
import { useAction } from '../hooks/useAsync.js'
import { CONTACT } from '../lib/constants.js'
import { Alert, Button, Card, Field, Input } from './ui.jsx'

function CodeInput({ id, value, onChange }) {
  return (
    <Input
      id={id}
      name="otp"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9 ]{6,7}"
      maxLength={7}
      required
      placeholder="123456"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}

/** Minta kode dari autentikator yang sudah terdaftar (setelah login, atau sebelum aksi sensitif). */
export function MfaChallenge({ title = 'Verifikasi dua langkah', intro, onDone }) {
  const { mfa, refreshMfa, signOut } = useAuth()
  const [code, setCode] = useState('')
  const [act, busy, error] = useAction()
  const factor = mfa.factors[0]

  const submit = (e) => {
    e.preventDefault()
    act('verify', async () => {
      await verifyTotp(factor.id, code)
      await refreshMfa()
      onDone?.()
    })
  }

  return (
    <Card className="mx-auto w-full max-w-md">
      <h2 className="mb-1 font-display text-xl font-bold">{title}</h2>
      <p className="mb-4 text-sm text-body">
        {intro ??
          'Buka aplikasi autentikator (Google Authenticator, Microsoft Authenticator, Authy) dan masukkan kode 6 angka untuk DeArtra.'}
      </p>
      {!factor ? (
        <Alert>Autentikator tidak ditemukan. Muat ulang halaman.</Alert>
      ) : (
        <form onSubmit={submit} autoComplete="off" className="flex flex-col gap-4">
          {error && <Alert>{error}</Alert>}
          <Field label="Kode autentikator" htmlFor="mfa-code">
            <CodeInput id="mfa-code" value={code} onChange={setCode} />
          </Field>
          <Button type="submit" loading={busy === 'verify'}>
            Verifikasi
          </Button>
          <button
            type="button"
            className="mono inline-flex min-h-11 items-center self-start underline underline-offset-4"
            onClick={() => signOut()}
          >
            Keluar
          </button>
          <p className="text-sm text-muted">
            Kehilangan ponsel? Hubungi {CONTACT.support} dari email akunmu untuk pemulihan.
          </p>
        </form>
      )}
    </Card>
  )
}

/** Daftarkan autentikator baru: pindai QR, lalu masukkan kode pertama. */
export function MfaSetup({ intro, onDone }) {
  const { refreshMfa } = useAuth()
  const [enroll, setEnroll] = useState(null)
  const [code, setCode] = useState('')
  const [act, busy, error] = useAction()

  const start = () => act('start', async () => setEnroll(await startTotpEnroll()))
  const submit = (e) => {
    e.preventDefault()
    act('verify', async () => {
      await verifyTotp(enroll.factorId, code)
      await refreshMfa()
      setEnroll(null)
      setCode('')
      onDone?.()
    })
  }

  if (!enroll) {
    return (
      <div className="flex flex-col gap-3">
        {intro && <p className="text-sm text-body">{intro}</p>}
        {error && <Alert>{error}</Alert>}
        <Button onClick={start} loading={busy === 'start'} className="self-start">
          Aktifkan autentikator
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} autoComplete="off" className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      <ol className="grid list-decimal gap-2 pl-5 text-sm text-body">
        <li>Pasang aplikasi autentikator di ponselmu.</li>
        <li>Pindai kode QR ini, atau masukkan kunci di bawahnya secara manual.</li>
        <li>Masukkan kode 6 angka yang muncul di aplikasi.</li>
      </ol>
      <img
        src={enroll.qr}
        alt="Kode QR untuk aplikasi autentikator"
        width={180}
        height={180}
        className="border bg-white p-2"
      />
      <p className="mono break-all text-sm">Kunci: {enroll.secret}</p>
      <Field label="Kode dari aplikasi" htmlFor="mfa-setup-code">
        <CodeInput id="mfa-setup-code" value={code} onChange={setCode} />
      </Field>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" loading={busy === 'verify'}>
          Simpan dan aktifkan
        </Button>
        <Button variant="outline" onClick={() => setEnroll(null)}>
          Batal
        </Button>
      </div>
    </form>
  )
}
