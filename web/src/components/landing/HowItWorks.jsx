import { Halftone, Reveal } from '../print.jsx'
import { howItWorks } from '../../data/content.js'
import { SectionHeading } from './ui.jsx'

const steps = [
  ['Pesan', howItWorks[0].body],
  ['Bayar', 'Bayar penuh lewat DOKU. Dana ditahan di DeArtra saat artist mulai mengerjakan.'],
  ['Karya dikirim', 'Periksa karya yang dikirim. Kamu bisa minta revisi sesuai jatah di setiap jasa.'],
  ['Setujui', 'Jika sudah sesuai, setujui karya agar dana diteruskan ke artist.'],
]

export default function HowItWorks() {
  return (
    <section id="cara-kerja" className="landing-section">
      <Reveal className="shell">
        <SectionHeading tag="Cara kerja">Dari brief sampai karya final.</SectionHeading>
        <ol className="steps-grid">
          {steps.map(([title, body], index) => (
            <li key={title}>
              <div className="step-number">
                <Halftone>{String(index + 1).padStart(2, '0')}</Halftone>
                <Halftone className="text-2xl">↗</Halftone>
              </div>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </Reveal>
    </section>
  )
}
