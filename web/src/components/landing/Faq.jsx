import { Reveal } from '../print.jsx'
import { faqs } from '../../data/content.js'
import { SectionHeading } from './ui.jsx'

// Alur pemesanan sudah tersedia dalam mode simulasi di aplikasi.
const questions = [
  { q: faqs[0].q, a: 'Saat ini DeArtra berjalan dalam mode simulasi. Pembayaran memakai uang uji coba.' },
  ...faqs.slice(1),
]

export default function Faq() {
  return (
    <section id="faq" className="landing-section">
      <Reveal className="shell landing-split">
        <SectionHeading tag="FAQ">Yang sering ditanyakan.</SectionHeading>
        <div className="landing-faq">
          {questions.map(({ q, a }) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </Reveal>
    </section>
  )
}
