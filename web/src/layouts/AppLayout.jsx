import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { getAppConfig } from '../api/payments.js'
import { isConfigured } from '../lib/supabase.js'
import { Alert } from '../components/ui.jsx'
import { PageMotion } from '../components/PageMotion.jsx'
import SiteHeader from '../components/SiteHeader.jsx'

function ModeBanner() {
  const [mode, setMode] = useState(null)

  useEffect(() => {
    if (!isConfigured) return
    getAppConfig()
      .then((result) => setMode(result.mode))
      .catch(() => {})
  }, [])

  if (!mode || mode === 'production') return null
  return (
    <div className="mode-banner">
      {mode === 'mock'
        ? 'Mode simulasi · Pembayaran tidak menggunakan uang sungguhan.'
        : 'Mode sandbox DOKU · Pembayaran menggunakan uang uji coba.'}
    </div>
  )
}

export default function AppLayout() {
  return (
    <div className="flex min-h-screen min-w-0 flex-col">
      <ModeBanner />
      <SiteHeader />
      <PageMotion className="shell app-main">
        {isConfigured ? (
          <Outlet />
        ) : (
          <Alert tone="amber">
            Supabase belum dikonfigurasi. Salin <code>web/.env.example</code> menjadi <code>web/.env.local</code> lalu
            isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY.
          </Alert>
        )}
      </PageMotion>
      <footer className="site-footer">
        <div className="shell footer-row mono">© {new Date().getFullYear()} DeArtra</div>
      </footer>
    </div>
  )
}
