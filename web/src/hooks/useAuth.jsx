// Status login global: { session, user, profile, loading, mfa, mfaPending, isAdmin, refreshProfile, refreshMfa, signOut }.
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { getProfile, getSession, onAuthChange, signOut as apiSignOut } from '../api/auth.js'
import { getMfaState } from '../api/mfa.js'
import { isConfigured } from '../lib/supabase.js'

const AuthContext = createContext(null)
const NO_MFA = { current: 'aal1', next: 'aal1', factors: [] }

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [mfa, setMfa] = useState(NO_MFA)
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async (user) => {
    setProfile(user ? await getProfile(user.id).catch(() => null) : null)
  }, [])

  const loadMfa = useCallback(async (s) => {
    setMfa(s ? await getMfaState().catch(() => NO_MFA) : NO_MFA)
  }, [])

  useEffect(() => {
    if (!isConfigured) {
      setLoading(false)
      return
    }
    getSession().then(async (s) => {
      setSession(s)
      await Promise.all([loadProfile(s?.user), loadMfa(s)])
      setLoading(false)
    })
    // Jangan await di dalam callback auth (anjuran supabase-js).
    return onAuthChange((s) => {
      setSession(s)
      setTimeout(() => {
        loadProfile(s?.user)
        loadMfa(s)
      }, 0)
    })
  }, [loadProfile, loadMfa])

  // Sudah punya autentikator tetapi sesi ini belum memasukkan kode.
  const mfaPending = Boolean(session) && mfa.next === 'aal2' && mfa.current !== 'aal2'

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    role: profile?.role ?? null,
    loading,
    mfa,
    mfaPending,
    // Sama dengan aturan server: admin hanya diakui pada sesi dua langkah.
    isAdmin: profile?.role === 'admin' && mfa.current === 'aal2',
    refreshProfile: () => loadProfile(session?.user),
    refreshMfa: () => loadMfa(true),
    signOut: apiSignOut,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>')
  return ctx
}
