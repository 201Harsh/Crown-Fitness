import { ExperienceRing } from '@/components/landing/ExperienceRing';
import { Faq } from '@/components/landing/Faq';
import { Hero } from '@/components/landing/Hero';
import { Motion } from '@/components/landing/Motion';
import { Coaching, Facilities, Manifesto, Marquee, Memberships, Tour } from '@/components/landing/Sections';
import { SiteFooter } from '@/components/landing/SiteFooter';
import { SiteHeader } from '@/components/landing/SiteHeader';
import { Visit } from '@/components/landing/Visit';
import './landing.css';

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'HealthClub',
  name: 'Crown Fitness',
  telephone: '+91 81415 21111',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '4th & 5th Floor, H.R. Stone, Near Croma, A.V. Road',
    addressLocality: 'Anand',
    addressRegion: 'Gujarat',
    addressCountry: 'IN',
  },
  openingHours: 'Mo-Sa',
  sameAs: ['https://www.instagram.com/crown_fitness_anand/'],
};

export default function HomePage() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <SiteHeader />
      <main id="main" className="landing">
        <Hero />
        <ExperienceRing />
        <Manifesto />
        <Facilities />
        <Marquee />
        <Tour />
        <Coaching />
        <Memberships />
        <Faq />
        <Visit />
      </main>
      <SiteFooter />
      <Motion />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
    </>
  );
}
