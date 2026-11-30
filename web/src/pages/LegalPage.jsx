// Halaman dokumen hukum (Kebijakan Privasi, Syarat & Ketentuan). Isi ada di data/legal.js.
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { privacy, terms } from '../data/legal.js'
import { LEGAL_VERSION } from '../lib/constants.js'
import { Card, PageHeader } from '../components/ui.jsx'
import './legal.css'

const DOCS = { privacy, terms }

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
          {doc === 'privacy' ? (
            <Link to="/syarat">Syarat &amp; Ketentuan</Link>
          ) : (
            <Link to="/privasi">Kebijakan Privasi</Link>
          )}{' '}
          · <Link to="/bantuan">Bantuan &amp; pengaduan</Link>
        </p>
      </Card>
    </>
  )
}
