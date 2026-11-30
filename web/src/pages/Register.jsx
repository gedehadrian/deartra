import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { signUp } from '../api/auth.js'
import { useAuth } from '../hooks/useAuth.jsx'
import { useAction } from '../hooks/useAsync.js'
import { Alert, Button, Card, Field, Input, PageHeader } from '../components/ui.jsx'

const ROLES = [
  { value: 'client', title: 'Saya mau pesan karya', body: 'Cari artist dan bayar dengan aman.' },
  { value: 'artist', title: 'Saya artist', body: 'Buka jasa commission dan terima order.' },
]

export default function Register() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    role: params.get('role') === 'artist' ? 'artist' : 'client',
    displayName: '',
    email: '',
    password: '',
    agreed: false,
  })
  const [info, setInfo] = useState('')
  const [act, busy, error, setError] = useAction()
  const home = form.role === 'artist' ? '/studio' : '/jasa'

  if (user) return <Navigate to={home} replace />

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const onSubmit = (e) => {
    e.preventDefault()
    if (form.password.length < 8) return setError('Kata sandi minimal 8 karakter.')
    if (!form.agreed) return setError('Centang persetujuan S&K, Kebijakan Privasi, dan usia 18+ dulu.')
    act('register', async () => {
      const { session } = await signUp(form)
      if (!session) setInfo('Akun dibuat. Cek email kamu untuk konfirmasi, lalu masuk.')
      else navigate(params.get('next') || home, { replace: true })
    })
  }

  return (
    <div className="auth-shell">
      <PageHeader title="Buat akun DeArtra" subtitle="Gratis. Pilih peranmu dulu." />
      <Card>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          {error && <Alert>{error}</Alert>}
          {info && <Alert tone="green">{info}</Alert>}
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="mb-2 text-sm font-semibold">Saya mendaftar sebagai</legend>
            {ROLES.map((r) => (
              <label key={r.value} className="role-option surface cursor-pointer p-4 hover:border-ink">
                <input
                  type="radio"
                  name="role"
                  value={r.value}
                  checked={form.role === r.value}
                  onChange={set('role')}
                  className="sr-only"
                />
                <span className="block font-semibold">{r.title}</span>
                <span className="mt-1 block role-note text-sm text-body">{r.body}</span>
              </label>
            ))}
          </fieldset>
          <Field label={form.role === 'artist' ? 'Nama artist' : 'Nama'} htmlFor="displayName">
            <Input
              id="displayName"
              name="displayName"
              autoComplete="nickname"
              required
              minLength={2}
              maxLength={60}
              value={form.displayName}
              onChange={set('displayName')}
            />
          </Field>
          <Field label="Email" htmlFor="email">
            <Input
              id="email"
              name="email"
              spellCheck={false}
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={set('email')}
            />
          </Field>
          <Field label="Kata sandi" hint="Minimal 8 karakter." htmlFor="password">
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              value={form.password}
              onChange={set('password')}
            />
          </Field>
          <label className="flex items-start gap-2 text-sm text-body">
            <input
              type="checkbox"
              name="agreed"
              className="mt-1 size-4 shrink-0"
              checked={form.agreed}
              onChange={(e) => setForm((f) => ({ ...f, agreed: e.target.checked }))}
              required
            />
            <span>
              Saya berusia minimal 18 tahun dan menyetujui{' '}
              <Link to="/syarat" target="_blank" className="font-semibold underline underline-offset-4">
                Syarat &amp; Ketentuan
              </Link>{' '}
              serta{' '}
              <Link to="/privasi" target="_blank" className="font-semibold underline underline-offset-4">
                Kebijakan Privasi
              </Link>{' '}
              DeArtra.
            </span>
          </label>
          <Button type="submit" loading={busy === 'register'} disabled={!form.agreed} className="w-full">
            Daftar
          </Button>
        </form>
      </Card>
      <p className="mt-4 text-center text-sm text-body">
        Sudah punya akun?{' '}
        <Link to="/masuk" className="font-semibold text-ink underline underline-offset-4">
          Masuk
        </Link>
      </p>
    </div>
  )
}
