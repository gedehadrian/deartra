import { Link } from 'react-router-dom'
import { Chip, Halftone, Reveal } from '../print.jsx'
import { categories } from '../../data/content.js'
import { SectionHeading } from './ui.jsx'

export default function Categories() {
  return (
    <section className="landing-section" id="kategori">
      <Reveal className="shell">
        <SectionHeading tag="Kategori jasa">Cari gaya yang cocok dengan idemu.</SectionHeading>
        <ul className="category-grid">
          {categories.map((category) => (
            <li key={category}>
              <Link to={`/jasa?${new URLSearchParams({ kategori: category })}`}>
                <Chip>{category}</Chip>
                <Halftone className="category-arrow">↗</Halftone>
              </Link>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  )
}
