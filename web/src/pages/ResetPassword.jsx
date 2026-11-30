// Tujuan tautan dari email "lupa kata sandi". supabase-js membaca token di URL dan membuat sesi pemulihan.
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { updatePassword } from '../api/auth.js'
import { useAuth } from '../hooks/useAuth.jsx'
import { useAction } from '../hooks/useAsync.js'
import { Alert, Button, Card, Field, Input, Loading, PageHeader } from '../components/ui.jsx'

export default function ResetPassword() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [waited, setWaited] = useState(false)
  const [act, busy, error, setError] = useAction()

  // Beri waktu supabase-js menukar token di URL menjadi sesi sebelum menyatakan tautan tidak valid.
  useEffect(() => {
    const t = setTimeout(() => setWaited(true), 2500)
    return () => clearTimeout(t)
  }, [])

  if (loading || (!user && !waited)) return <Loading />

  if (!user) {
    return (
      <div className="auth-shell">
        <PageHeader title="Tautan tidak valid" />
        <Card>
          <Alert tone="amber">Tautan atur ulang sudah kedaluwarsa atau pernah dipakai. Minta tautan baru.</Alert>
          <Link to="/lupa-sandi" className="mt-4 inline-block font-semibold underline underline-offset-4">
            Minta tautan baru
          </Link>
        </Card>
      </div>
    )
  }

  const onSubmit = (e) => {
    e.preventDefault()
    if (password.length < 8) return setError('Kata sandi minimal 8 karakter.')
    if (password !== confirm) return setError('Konfirmasi kata sandi tidak sama.')
    act('save', async () => {
      await updatePassword(password)
      navigate('/pengaturan?sandi=baru', { replace: true })
    })
  }

  return (
    <div className="auth-shell">
      <PageHeader title="Buat kata sandi baru" subtitle={`Untuk ${user.email}`} />
      <Card>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          {error && <Alert>{error}</Alert>}
          <Field label="Kata sandi baru" hint="Minimal 8 karakter." htmlFor="password">
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Field label="Ulangi kata sandi baru" htmlFor="confirm">
            <Input
              id="confirm"
              type="password"
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </Field>
          <Button type="submit" loading={busy === 'save'} className="w-full">
            Simpan kata sandi
          </Button>
        </form>
      </Card>
    </div>
  )
}
