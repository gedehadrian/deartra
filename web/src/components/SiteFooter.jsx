// Footer bersama untuk landing dan halaman aplikasi: identitas usaha, kontak, dan tautan kebijakan.
import { Link } from 'react-router-dom'
import { footerLinks } from '../data/content.js'
import { COMPANY, CONTACT } from '../lib/constants.js'

export default function SiteFooter({ anchors = [] }) {
  return (
    <footer className="site-footer">
      <div className="shell footer-row">
        <div className="grid gap-1 text-sm">
          <span className="mono">© {new Date().getFullYear()} DeArtra</span>
          <span className="text-body">
            {COMPANY.name} · NIB {COMPANY.nib}
          </span>
          <span className="text-body">
            <a className="underline underline-offset-4" href={`mailto:${CONTACT.support}`}>
              {CONTACT.support}
            </a>
            {CONTACT.phone && (
              <>
                {' · WhatsApp '}
                <a
                  className="underline underline-offset-4"
                  href={CONTACT.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {CONTACT.phone}
                </a>
              </>
            )}
          </span>
          {CONTACT.address && <span className="text-body">{CONTACT.address}</span>}
          <span className="text-body">Terdaftar sebagai PSE Lingkup Privat No. {COMPANY.pse}</span>
        </div>
        <nav aria-label="Tautan footer" className="flex flex-wrap gap-x-5 gap-y-1">
          {anchors.map(({ href, label }) => (
            <a key={href} className="mono inline-flex min-h-11 items-center hover:underline" href={href}>
              {label}
            </a>
          ))}
          {footerLinks.map(({ to, label }) => (
            <Link key={to} className="mono inline-flex min-h-11 items-center hover:underline" to={to}>
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}
