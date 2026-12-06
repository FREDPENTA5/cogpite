import type { Metadata } from 'next'
import Link from 'next/link'
import Page, { JsonLd } from '@/components/site/Page'
import RequestForm from '@/components/site/RequestForm'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Contact Cogpite',
  description: `Contact Cogpite in ${SITE.city}, ${SITE.country}: questions about tender alerts, plans, billing or partnerships. Email ${SITE.email}.`,
  alternates: { canonical: '/contact' },
  openGraph: { url: '/contact', title: 'Contact Cogpite' },
}

export default function ContactPage() {
  return (
    <Page crumbs={[{ name: 'Home', href: '/' }, { name: 'Contact', href: '/contact' }]}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ContactPage',
          url: `${SITE.url}/contact`,
          mainEntity: {
            '@id': `${SITE.url}/#organization`,
            '@type': 'Organization',
            name: SITE.name,
            email: SITE.email,
            contactPoint: { '@type': 'ContactPoint', contactType: 'sales', email: SITE.email, areaServed: ['UG', 'KE', 'RW', 'TZ'], availableLanguage: 'English' },
          },
        }}
      />
      <h1 className="text-[34px] md:text-[48px] font-light text-[#111] leading-[1.1] tracking-[-0.02em] mb-5">Contact us</h1>
      <p className="text-[16px] md:text-[17px] text-slate-600 font-light leading-relaxed mb-10">
        Questions about tenders, plans, billing or a partnership? Send a message and we will reply by email.
      </p>

      <div className="grid sm:grid-cols-3 gap-4 mb-12 text-[15px]">
        <div className="rounded-xl bg-[#f6f6f6] p-5">
          <h2 className="text-[13px] font-semibold text-slate-500 mb-1">Email</h2>
          <a href={`mailto:${SITE.email}`} className="text-slate-900 hover:underline break-all">{SITE.email}</a>
        </div>
        <div className="rounded-xl bg-[#f6f6f6] p-5">
          <h2 className="text-[13px] font-semibold text-slate-500 mb-1">Based in</h2>
          <p className="text-slate-900">{SITE.city}, {SITE.country}</p>
        </div>
        <div className="rounded-xl bg-[#f6f6f6] p-5">
          <h2 className="text-[13px] font-semibold text-slate-500 mb-1">Social</h2>
          <a href={SITE.linkedin} target="_blank" rel="me noopener" className="block text-slate-900 hover:underline">LinkedIn</a>
          <a href={SITE.twitter} target="_blank" rel="me noopener" className="block text-slate-900 hover:underline">X (Twitter)</a>
        </div>
      </div>

      <div className="rounded-2xl ring-1 ring-slate-200 p-6 md:p-8">
        <RequestForm subject="Website enquiry" button="Send message" />
      </div>
      <p className="mt-8 text-[15px] text-slate-600">
        Want to see the product first? <Link href="/demo" className="underline">Book a demo</Link>.
      </p>
    </Page>
  )
}
