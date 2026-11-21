import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.jsx'
import { Alert, Loading } from './ui.jsx'

/** Bungkus halaman yang wajib login. role opsional: 'artist' | 'admin' (admin selalu lolos). */
export default function RequireAuth({ role, children }) {
  const { user, profile, loading } = useAuth()
  const location = useLocation()
  if (loading || (user && !profile)) return <Loading />
  if (!user) return <Navigate to={`/masuk?next=${encodeURIComponent(location.pathname)}`} replace />
  if (role && profile.role !== role && profile.role !== 'admin') {
    return <Alert>Halaman ini khusus {role}.</Alert>
  }
  return children
}
