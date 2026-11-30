import { useState } from 'react'
import { Link } from 'react-router-dom'
import { requestPasswordReset } from '../api/auth.js'
import { useAction } from '../hooks/useAsync.js'
import { Alert, Button, Card, Field, Input, PageHeader } from '../components/ui.jsx'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [act, busy, error] = useAction()

  const onSubmit = (e) => {
    e.preventDefault()
    act('reset', async () => {
      await requestPasswordReset(email)
      setSent(true)
    })
  }

  return (
    <div className="auth-shell">
      <PageHeader title="Lupa kata sandi" subtitle="Kami kirim tautan untuk membuat kata sandi baru." />
      <Card>
        {sent ? (
          <Alert tone="green">
            Kalau email itu terdaftar, tautan atur ulang sudah dikirim. Cek kotak masuk dan folder spam. Tautan berlaku
            sebentar, jadi segera dibuka.
          </Alert>
        ) : (
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            {error && <Alert>{error}</Alert>}
            <Field label="Email akun" htmlFor="email">
              <Input
                id="email"
                name="email"
                type="email"
                spellCheck={false}
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Button type="submit" loading={busy === 'reset'} className="w-full">
              Kirim tautan
            </Button>
          </form>
        )}
      </Card>
      <p className="mt-4 text-center text-sm text-body">
        Ingat kata sandimu?{' '}
        <Link to="/masuk" className="font-semibold text-ink underline underline-offset-4">
          Masuk
        </Link>
      </p>
    </div>
  )
}
