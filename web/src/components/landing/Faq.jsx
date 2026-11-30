import { Reveal } from '../print.jsx'
import { faqs } from '../../data/content.js'
import { SectionHeading } from './ui.jsx'

export default function Faq() {
  return (
    <section id="faq" className="landing-section">
      <Reveal className="shell landing-split">
        <SectionHeading tag="FAQ">Yang sering ditanyakan.</SectionHeading>
        <div className="landing-faq">
          {faqs.map(({ q, a }) => (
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
