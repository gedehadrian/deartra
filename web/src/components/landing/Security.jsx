import { Chip, Reveal } from '../print.jsx'
import { securityPoints } from '../../data/content.js'
import { SectionHeading } from './ui.jsx'
import Policy from './Policy.jsx'

export default function Security() {
  return (
    <section id="keamanan" className="landing-section">
      <Reveal className="shell">
        <SectionHeading tag="Keamanan dana">Kamu setujui karya, dana diteruskan.</SectionHeading>
        <div className="landing-split">
          <div className="surface p-5 sm:p-7">
            <p className="mono mb-2">Pembayaran DOKU</p>
            <p className="text-body">{securityPoints[0].body}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {['Virtual Account', 'QRIS · segera hadir', 'E-wallet · segera hadir'].map((method) => (
                <li key={method}>
                  <Chip>{method}</Chip>
                </li>
              ))}
            </ul>
          </div>
          <Policy />
        </div>
      </Reveal>
    </section>
  )
}
