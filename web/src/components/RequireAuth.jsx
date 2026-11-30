import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.jsx'
import { MfaChallenge, MfaSetup } from './Mfa.jsx'
import { Alert, Card, Loading } from './ui.jsx'

/** Bungkus halaman yang wajib login. role opsional: 'artist' | 'admin' (admin selalu lolos). */
export default function RequireAuth({ role, children }) {
  const { user, profile, loading, mfa, mfaPending } = useAuth()
  const location = useLocation()
  if (loading || (user && !profile)) return <Loading />
  if (!user) return <Navigate to={`/masuk?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  // Pengguna yang sudah mengaktifkan autentikator wajib memasukkan kode sebelum membuka halaman apa pun.
  if (mfaPending) return <MfaChallenge />
  if (role && profile.role !== role && profile.role !== 'admin') {
    return <Alert>Halaman ini khusus {role}.</Alert>
  }
  // Admin wajib dua langkah; tanpa itu server juga tidak mengakui hak admin.
  if (role === 'admin' && profile.role === 'admin' && mfa.current !== 'aal2') {
    return (
      <Card className="mx-auto w-full max-w-md">
        <h2 className="mb-1 font-display text-xl font-bold">Admin wajib verifikasi dua langkah</h2>
        <p className="mb-4 text-sm text-body">
          Akun admin bisa memproses penarikan dana dan melihat data semua pengguna, jadi wajib memakai aplikasi
          autentikator.
        </p>
        <MfaSetup />
      </Card>
    )
  }
  return children
}
