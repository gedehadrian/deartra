import SiteFooter from '../SiteFooter.jsx'
import { navLinks } from '../../data/content.js'

export default function Footer() {
  return <SiteFooter anchors={navLinks} />
}
