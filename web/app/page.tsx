import type { Metadata } from 'next'
import LandingPage from '@/components/LandingPage'
import { JsonLd } from '@/components/site/Page'

export const metadata: Metadata = {
  title: { absolute: 'Cogpite — AI Tender & RFP Intelligence Platform' },
  description:
    'Cogpite is an AI tender and RFP intelligence platform. Automatically monitor government and donor portals across East Africa, extract tender requirements with AI, and win more bids.',
  alternates: { canonical: '/' },
}

export default function Home() {
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          '@id': 'https://cogpite.com/#website',
          name: 'Cogpite',
          url: 'https://cogpite.com/',
          inLanguage: 'en',
          publisher: { '@id': 'https://cogpite.com/#organization' },
          description: 'AI-powered tender and RFP intelligence platform for East African ICT firms.',
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          '@id': 'https://cogpite.com/#organization',
          name: 'Cogpite',
          url: 'https://cogpite.com/',
          logo: 'https://cogpite.com/cogpite-logo-1000px.png',
          description:
            'AI-powered tender and RFP intelligence platform helping ICT firms discover, qualify, and win government and donor tenders across Uganda, Kenya, Rwanda, and Tanzania.',
          email: 'hello@cogpite.com',
          foundingDate: '2024',
          sameAs: ['https://twitter.com/cogpite', 'https://linkedin.com/company/cogpite'],
          address: {
            '@type': 'PostalAddress',
            addressCountry: 'UG',
            addressRegion: 'Kampala',
          },
          areaServed: [
            { '@type': 'Country', name: 'Uganda' },
            { '@type': 'Country', name: 'Kenya' },
            { '@type': 'Country', name: 'Rwanda' },
            { '@type': 'Country', name: 'Tanzania' },
          ],
          knowsAbout: [
            'AI Tender Intelligence',
            'AI RFP Software',
            'Government Procurement Intelligence',
            'Automated Tender Alerts',
            'PPDA Uganda',
            'PPRA Kenya',
            'RPPA Rwanda',
            'PPRA Tanzania',
          ],
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: 'Cogpite',
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web',
          url: 'https://cogpite.com/',
          publisher: { '@id': 'https://cogpite.com/#organization' },
          offers: {
            '@type': 'AggregateOffer',
            lowPrice: '99',
            highPrice: '499',
            priceCurrency: 'USD',
            offerCount: '2',
          },
          description:
            'AI-powered RFP and tender intelligence platform that monitors public procurement portals, extracts requirements and tech stack with AI, and scores matching bids.',
        }}
      />
      <LandingPage />
    </>
  )
}
