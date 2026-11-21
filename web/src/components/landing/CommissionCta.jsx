import { LinkButton } from '../ui.jsx'
import { HalftoneMark, Reveal } from '../print.jsx'
import { SectionHeading } from './ui.jsx'

export default function CommissionCta() {
  return (
    <section id="early-access" className="landing-section landing-inverse">
      <Reveal className="shell landing-split items-center">
        <div>
          <SectionHeading tag="Jelajahi jasa">Sudah punya ide untuk karya berikutnya?</SectionHeading>
          <LinkButton to="/jasa" variant="outline">
            Lihat katalog jasa
          </LinkButton>
        </div>
        <HalftoneMark className="mx-auto hidden size-32 text-white sm:block" />
      </Reveal>
    </section>
  )
}
