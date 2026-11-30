import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { signIn } from '../api/auth.js'
import { useAuth } from '../hooks/useAuth.jsx'
import { useAction } from '../hooks/useAsync.js'
import { MfaChallenge } from '../components/Mfa.jsx'
import { Alert, Button, Card, Field, Input, Loading, PageHeader } from '../components/ui.jsx'

export default function Login() {
  const { user, mfaPending, refreshMfa } = useAuth()
  const [checking, setChecking] = useState(false)
  const [params] = useSearchParams()
  const next = params.get('next') || '/pesanan'
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [act, busy, error] = useAction()

  // Langkah kedua: akun yang sudah mengaktifkan autentikator.
  if (user && checking) return <Loading />
  if (user && mfaPending) {
    return (
      <div className="auth-shell">
        <MfaChallenge onDone={() => navigate(next, { replace: true })} />
      </div>
    )
  }
  if (user) return <Navigate to={next} replace />

  const onSubmit = (e) => {
    e.preventDefault()
    act('login', async () => {
      setChecking(true)
      try {
        await signIn(form)
        // Cek dulu apakah akun ini memakai autentikator; render di atas yang mengarahkan.
        await refreshMfa()
      } finally {
        setChecking(false)
      }
    })
  }

  return (
    <div className="auth-shell">
      <PageHeader title="Masuk ke DeArtra" subtitle="Lanjutkan pesanan atau kelola jasamu." />
      <Card>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          {error && <Alert>{error}</Alert>}
          <Field label="Email" htmlFor="email">
            <Input
              id="email"
              name="email"
              spellCheck={false}
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>
          <Field label="Kata sandi" htmlFor="password">
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </Field>
          <Link to="/lupa-sandi" className="-mt-2 self-end text-sm underline underline-offset-4">
            Lupa kata sandi?
          </Link>
          <Button type="submit" loading={busy === 'login'} className="w-full">
            Masuk
          </Button>
        </form>
      </Card>
      <p className="mt-4 text-center text-sm text-body">
        Belum punya akun?{' '}
        <Link
          to={`/daftar?next=${encodeURIComponent(next)}`}
          className="font-semibold text-ink underline underline-offset-4"
        >
          Daftar
        </Link>
      </p>
    </div>
  )
}
