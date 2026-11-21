// Status login global: { session, user, profile, loading, refreshProfile, signOut }.
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { getProfile, getSession, onAuthChange, signOut as apiSignOut } from '../api/auth.js'
import { isConfigured } from '../lib/supabase.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async (user) => {
    setProfile(user ? await getProfile(user.id).catch(() => null) : null)
  }, [])

  useEffect(() => {
    if (!isConfigured) {
      setLoading(false)
      return
    }
    getSession().then(async (s) => {
      setSession(s)
      await loadProfile(s?.user)
      setLoading(false)
    })
    // Jangan await di dalam callback auth (anjuran supabase-js).
    return onAuthChange((s) => {
      setSession(s)
      setTimeout(() => loadProfile(s?.user), 0)
    })
  }, [loadProfile])

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    role: profile?.role ?? null,
    loading,
    refreshProfile: () => loadProfile(session?.user),
    signOut: apiSignOut,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>')
  return ctx
}
