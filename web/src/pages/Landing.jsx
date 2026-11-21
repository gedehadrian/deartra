import { PageMotion } from '../components/PageMotion.jsx'
import SiteHeader from '../components/SiteHeader.jsx'
import Hero from '../components/landing/Hero.jsx'
import SmoothScroll from '../components/landing/SmoothScroll.jsx'
import HowItWorks from '../components/landing/HowItWorks.jsx'
import Categories from '../components/landing/Categories.jsx'
import ForArtists from '../components/landing/ForArtists.jsx'
import Security from '../components/landing/Security.jsx'
import Faq from '../components/landing/Faq.jsx'
import CommissionCta from '../components/landing/CommissionCta.jsx'
import Footer from '../components/landing/Footer.jsx'

export default function Landing() {
  return (
    <>
      <SmoothScroll />
      <SiteHeader landing />
      <PageMotion className="landing-page">
        <Hero />
        <HowItWorks />
        <Categories />
        <ForArtists />
        <Security />
        <Faq />
        <CommissionCta />
      </PageMotion>
      <Footer />
    </>
  )
}
