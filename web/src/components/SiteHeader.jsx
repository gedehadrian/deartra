import { useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.jsx'
import { navLinks } from '../data/content.js'
import { CloseIcon, MenuIcon } from './icons.jsx'
import { LinkButton } from './ui.jsx'

function Navigation({ landing, profile, onNavigate }) {
  if (landing) {
    return navLinks.map(({ href, label }) => (
      <a key={href} href={href} className="landing-nav-link" onClick={onNavigate}>
        {label}
      </a>
    ))
  }

  const items = [{ to: '/jasa', label: 'Jasa' }]
  if (profile) items.push({ to: '/pesanan', label: 'Pesanan' })
  if (profile?.role === 'artist') items.push({ to: '/studio', label: 'Studio' }, { to: '/saldo', label: 'Saldo' })
  if (profile?.role === 'admin') items.push({ to: '/admin', label: 'Admin' })

  return items.map(({ to, label }) => (
    <NavLink key={to} to={to} className="path-chip path-chip--control nav-chip" onClick={onNavigate}>
      <span className="chip-mark" aria-hidden="true">
        /
      </span>
      <span className="chip-label">{label}</span>
    </NavLink>
  ))
}

function AccountLinks({ landing, profile, onSignOut, onNavigate }) {
  if (profile && !landing) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="max-w-40 truncate text-sm">Hai, {profile.display_name}</span>
        <Link
          to="/pengaturan"
          className="mono inline-flex min-h-11 items-center underline underline-offset-4"
          onClick={onNavigate}
        >
          Pengaturan
        </Link>
        <button type="button" className="mono min-h-11 underline underline-offset-4" onClick={onSignOut}>
          Keluar
        </button>
      </div>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Link to="/masuk" className="mono inline-flex min-h-11 items-center hover:underline" onClick={onNavigate}>
        Masuk
      </Link>
      {landing ? (
        <Link to="/jasa" className="landing-nav-cta" onClick={onNavigate}>
          Jelajahi jasa <span aria-hidden="true">↗</span>
        </Link>
      ) : (
        <LinkButton to="/daftar" onClick={onNavigate}>
          Daftar
        </LinkButton>
      )}
    </div>
  )
}

export default function SiteHeader({ landing = false }) {
  const { profile, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const toggle = useRef(null)
  const navigate = useNavigate()
  const close = () => setOpen(false)
  const account = {
    landing,
    profile,
    onNavigate: close,
    onSignOut: async () => {
      await signOut()
      close()
      navigate('/')
    },
  }

  return (
    <>
      <a href="#konten" className="skip-link">
        Lewati ke konten
      </a>
      <header
        className={landing ? 'site-header landing-header' : 'site-header'}
        onKeyDown={(event) => {
          if (open && event.key === 'Escape') {
            close()
            toggle.current?.focus()
          }
        }}
      >
        <div className="shell nav-row">
          <Link to="/" className="nav-logo" aria-label="DeArtra, ke beranda" onClick={close}>
            <img src="/logo-deartra.svg" alt="" width="157" height="36" />
          </Link>
          <nav aria-label="Navigasi utama" className="nav-menu max-lg:hidden">
            <Navigation landing={landing} profile={profile} />
          </nav>
          <div className="max-lg:hidden">
            <AccountLinks {...account} />
          </div>
          <button
            ref={toggle}
            type="button"
            className="menu-toggle lg:hidden"
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? 'Tutup menu' : 'Buka menu'}
            onClick={() => setOpen(!open)}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
        <div id="menu-mobile" hidden={!open} className="lg:hidden">
          <nav aria-label="Navigasi utama" className="shell mobile-menu">
            <Navigation landing={landing} profile={profile} onNavigate={close} />
            <AccountLinks {...account} />
          </nav>
        </div>
      </header>
    </>
  )
}
