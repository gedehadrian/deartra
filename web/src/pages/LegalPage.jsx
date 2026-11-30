// Halaman dokumen hukum (Kebijakan Privasi, Syarat & Ketentuan, Pengembalian Dana). Isi ada di data/legal.js.
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { privacy, refund, terms } from '../data/legal.js'
import { LEGAL_VERSION } from '../lib/constants.js'
import { Card, PageHeader } from '../components/ui.jsx'
import './legal.css'

const DOCS = { privacy, terms, refund }

const LINKS = [
  { doc: 'terms', to: '/syarat', label: 'Syarat & Ketentuan' },
  { doc: 'privacy', to: '/privasi', label: 'Kebijakan Privasi' },
  { doc: 'refund', to: '/pengembalian-dana', label: 'Kebijakan Pengembalian Dana' },
]

function Body({ items }) {
  return items.map((item, i) =>
    typeof item === 'string' ? (
      <p key={i}>{item}</p>
    ) : (
      <ul key={i}>
        {item.list.map((li) => (
          <li key={li}>{li}</li>
        ))}
      </ul>
    ),
  )
}

export default function LegalPage({ doc }) {
  const content = DOCS[doc]
  useEffect(() => {
    const previous = document.title
    document.title = `${content.title} · DeArtra`
    return () => {
      document.title = previous
    }
  }, [content.title])

  return (
    <>
      <PageHeader title={content.title} subtitle={`Versi ${LEGAL_VERSION}`} section="Legal" />
      <Card className="legal-doc">
        <p>{content.intro}</p>
        <nav aria-label="Daftar isi" className="legal-toc">
          {content.sections.map((s) => (
            <a key={s.id} href={`#${s.id}`}>
              {s.title}
            </a>
          ))}
        </nav>
        {content.sections.map((s) => (
          <section key={s.id} id={s.id}>
            <h2>{s.title}</h2>
            <Body items={s.body} />
          </section>
        ))}
        <p className="legal-foot">
          Lihat juga{' '}
          {LINKS.filter((l) => l.doc !== doc).map((l) => (
            <span key={l.to}>
              <Link to={l.to}>{l.label}</Link> ·{' '}
            </span>
          ))}
          <Link to="/kontak">Hubungi Kami</Link>
        </p>
      </Card>
    </>
  )
}
