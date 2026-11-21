import { LinkButton } from '../ui.jsx'
import { Receipt, Reveal } from '../print.jsx'
import { artistPerks } from '../../data/content.js'
import { SectionHeading } from './ui.jsx'

export default function ForArtists() {
  return (
    <section id="untuk-artist" className="landing-section landing-inverse">
      <Reveal className="shell landing-split">
        <div>
          <SectionHeading tag="Untuk artist">Buka jasa. Kerjakan karya.</SectionHeading>
          <ul className="inverse-copy mb-6 grid gap-2">
            {artistPerks.map(({ strong, rest }) => (
              <li key={strong}>
                <strong className="text-white">{strong}</strong> {rest}
              </li>
            ))}
          </ul>
          <LinkButton to="/daftar?role=artist" variant="outline">
            Daftar sebagai artist
          </LinkButton>
        </div>
        <div className="surface p-5 text-ink sm:p-7">
          <Receipt
            title="Pembagian dana"
            rows={[
              ['Klien membayar', '100%'],
              ['Komisi DeArtra', '10%'],
            ]}
            total={['Untuk artist', '90%']}
          />
        </div>
      </Reveal>
    </section>
  )
}
