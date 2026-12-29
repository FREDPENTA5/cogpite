import type { Metadata } from 'next'
import Link from 'next/link'
import Page, { JsonLd } from '@/components/site/Page'
import ReadinessChecker from '@/components/site/ReadinessChecker'
import { DEFAULT_OG_IMAGES, SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Free East Africa Tender Readiness Checker',
  description:
    'Check if your firm is eligible to bid on government tenders in Uganda (eGP 2.0), Kenya (e-GP & ICTA), Rwanda (Umucyo), or Tanzania (NeST) in 60 seconds.',
  alternates: { canonical: '/tools/tender-readiness-checker' },
  openGraph: {
    url: '/tools/tender-readiness-checker',
    title: 'Free East Africa Tender Readiness Checker | Cogpite',
    description:
      'Interactive go/no-go compliance checklist for Uganda, Kenya, Rwanda, and Tanzania government ICT tenders.',
    images: DEFAULT_OG_IMAGES,
  },
}

const FAQS = [
  {
    q: 'Why do most government tenders in East Africa fail at preliminary evaluation?',
    a: 'Most disqualifications happen before technical proposals are even opened—due to missing e-procurement registration, expired tax clearance certificates, mismatched business registry records, missing ICTA/NITA-U approvals, or bid security validity errors.',
  },
  {
    q: 'Does this checklist cover Uganda, Kenya, Rwanda, and Tanzania?',
    a: 'Yes. Switch tabs to check mandatory compliance gates for eGP 2.0 Uganda (PPDA), e-GP Kenya (PPRA & ICTA), Umucyo Rwanda (GovCA & RPPA), and NeST Tanzania (GePG e-wallet & PPRA).',
  },
]

export default function TenderReadinessCheckerPage() {
  const url = `${SITE.url}/tools/tender-readiness-checker`
  return (
    <Page wide crumbs={[{ name: 'Home', href: '/' }, { name: 'Tools', href: '/tools/tender-readiness-checker' }]}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'East Africa Tender Readiness Checker',
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web',
          url,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          publisher: { '@id': `${SITE.url}/#organization` },
          description:
            'Interactive compliance and go/no-go readiness checker for government ICT tenders in Uganda, Kenya, Rwanda, and Tanzania.',
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQS.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        }}
      />

      <header className="max-w-3xl mb-10">
        <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#477a56] mb-2">Free interactive tool</p>
        <h1 className="text-[32px] md:text-[48px] font-light text-[#111] leading-[1.1] tracking-[-0.02em] mb-4">
          East Africa Tender Readiness Checker
        </h1>
        <p className="text-[16px] md:text-[17px] text-slate-600 font-light leading-relaxed">
          Score your firm’s bid eligibility in 60 seconds before spending days writing a proposal. Select your target country to
          verify mandatory e-procurement, tax, licensing, and bid security gates.
        </p>
      </header>

      <ReadinessChecker />

      <section className="mt-14 max-w-3xl">
        <h2 className="text-[22px] font-semibold text-[#111] tracking-tight mb-5">Frequently asked questions</h2>
        <div className="space-y-5">
          {FAQS.map((f) => (
            <div key={f.q} className="border-b border-slate-200 pb-4">
              <h3 className="text-[16px] font-semibold text-[#111] mb-1.5">{f.q}</h3>
              <p className="text-[15px] text-slate-600 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-[14px] text-slate-600">
          Want AI to check tender requirements automatically? Explore{' '}
          <Link href="/ai-rfp-software" className="text-[#477a56] font-medium hover:underline">
            Cogpite AI RFP Software
          </Link>{' '}
          or{' '}
          <Link href="/ai-tender-intelligence" className="text-[#477a56] font-medium hover:underline">
            AI Tender Intelligence
          </Link>
          .
        </p>
      </section>
    </Page>
  )
}
