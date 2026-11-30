import { Link } from 'react-router-dom'
import { navLinks } from '../../data/content.js'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-row">
        <span className="mono">© {new Date().getFullYear()} DeArtra</span>
        <nav aria-label="Navigasi footer" className="flex flex-wrap gap-x-5 gap-y-2">
          {navLinks.map(({ href, label }) => (
            <a key={href} className="mono inline-flex min-h-11 items-center hover:underline" href={href}>
              {label}
            </a>
          ))}
          <Link className="mono inline-flex min-h-11 items-center hover:underline" to="/syarat">
            Syarat
          </Link>
          <Link className="mono inline-flex min-h-11 items-center hover:underline" to="/privasi">
            Privasi
          </Link>
          <Link className="mono inline-flex min-h-11 items-center hover:underline" to="/bantuan">
            Bantuan
          </Link>
        </nav>
      </div>
    </footer>
  )
}
