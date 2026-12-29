import type { Metadata } from 'next'
import Link from 'next/link'
import Page, { JsonLd } from '@/components/site/Page'
import PricingSection from '@/components/pricing/PricingSection'
import { DEFAULT_OG_IMAGES, PLANS, SITE } from '@/lib/site'
import { ChevronRight } from 'lucide-react'

export const metadata: Metadata = {
  title: { absolute: 'Pricing | Cogpite' },
  description:
    'Cogpite pricing for East Africa tender intelligence: Local Scout ($99/mo or UGX 365,000) and Enterprise Hunter ($499/mo or UGX 1,850,000). Pay by card or Mobile Money.',
  alternates: { canonical: '/pricing' },
  openGraph: {
    url: '/pricing',
    title: 'Pricing | Cogpite',
    description: 'Local Scout $99/month. Enterprise Hunter $499/month. Pay with USD cards or MTN & Airtel Mobile Money.',
    images: DEFAULT_OG_IMAGES,
  },
}

const INCLUDED = [
  'Daily portal scraping (e-GP Uganda, Kenya PPIP, World Bank)',
  'Structured deadline countdowns',
  'Workspace saved tender pipeline & team notes',
  'Search by agency, keyword, and sector',
  'USD card billing via Bachs & UGX Mobile Money via MarzPay',
  'Cancel or switch plans anytime',
]

const COMPARE: [string, string, string][] = [
  ['Markets covered', '1 country', 'Uganda, Kenya, Rwanda & Tanzania'],
  ['Alert rules', '3 rules', 'Unlimited'],
  ['Team seats', '2 seats', 'Unlimited'],
  ['Saved tenders', '50 tenders', 'Unlimited'],
  ['AI extraction (tech stack, budget tier, complexity)', '—', 'Included'],
  ['Real-time email & webhook alerts', '—', 'Included'],
  ['REST API access', '—', 'Included'],
  ['Priority bid-team support', '—', 'Included'],
]

const FAQS = [
  {
    q: 'How much does Cogpite cost?',
    a: 'Local Scout costs $99/month (or UGX 365,000 for 30 days) and covers one country with 3 alert rules, 2 team seats, and up to 50 saved tenders. Enterprise Hunter costs $499/month (or UGX 1,850,000 for 30 days) and covers Uganda, Kenya, Rwanda, and Tanzania with AI extraction, unlimited alerts, unlimited seats, and API access.',
  },
  {
    q: 'What payment methods are accepted?',
    a: 'Pay monthly in USD with Visa or Mastercard via Bachs, or pay in Uganda Shillings with MTN MoMo and Airtel Money via MarzPay directly from Settings > Billing.',
  },
  {
    q: 'Can I upgrade or cancel anytime?',
    a: 'Yes. Start on Local Scout and upgrade to Enterprise Hunter whenever you expand into more East African markets. Card subscriptions can be managed or canceled anytime from your billing portal.',
  },
  {
    q: 'Do you offer a demo before I pay?',
    a: `Yes. Book a 15-minute walkthrough and we will show you live tenders matching your firm. You can also email ${SITE.email}.`,
  },
]

export default function PricingPage() {
  return (
    <Page wide crumbs={[{ name: 'Home', href: '/' }, { name: 'Pricing', href: '/pricing' }]}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: 'Cogpite',
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web',
          url: `${SITE.url}/pricing`,
          publisher: { '@id': `${SITE.url}/#organization` },
          offers: PLANS.map((p) => ({
            '@type': 'Offer',
            name: p.name,
            price: p.price,
            priceCurrency: 'USD',
            url: `${SITE.url}/pricing`,
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              price: p.price,
              priceCurrency: 'USD',
              billingDuration: 'P1M',
              unitText: 'MONTH',
            },
          })),
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        }}
      />

      {/* Bachs-style Left-Aligned Header */}
      <header className="max-w-2xl mb-10 md:mb-12">
        <h1 className="text-[36px] sm:text-[48px] md:text-[56px] font-normal text-[#0b0c10] leading-[1.04] tracking-[-0.04em] mb-4">
          Simple, transparent pricing.
        </h1>
        <p className="text-[16px] text-[#5d606e] leading-relaxed">
          No setup fees. Choose your market coverage and pay with USD cards or Uganda Mobile Money.
        </p>
      </header>

      <PricingSection />

      {/* Included in every plan — Bachs hairline 3-col grid */}
      <section className="mt-16 pt-12 border-t border-[#e7e9f0]">
        <h2 className="text-[22px] sm:text-[26px] font-normal text-[#0b0c10] tracking-[-0.03em] mb-6">
          Included in every plan
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#e7e9f0]">
          {INCLUDED.map((item) => (
            <div key={item} className="p-5 border-r border-b border-[#e7e9f0] text-[14px] text-[#374151] bg-white">
              {item}
            </div>
          ))}
        </div>
      </section>

      {/* Clean Comparison Table */}
      <section id="compare" className="mt-16 pt-12 border-t border-[#e7e9f0]">
        <h2 className="text-[22px] sm:text-[26px] font-normal text-[#0b0c10] tracking-[-0.03em] mb-6">
          Compare plans
        </h2>
        <div className="border border-[#e7e9f0] rounded-[8px] bg-white overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[520px]">
            <thead>
              <tr className="border-b border-[#e7e9f0] bg-[#f7f8fb]">
                <th scope="col" className="py-3.5 px-5 text-[12px] font-medium uppercase tracking-[0.06em] text-[#5d606e]">
                  Capability
                </th>
                <th scope="col" className="py-3.5 px-5 text-[13px] font-medium text-[#0b0c10]">
                  Local Scout
                </th>
                <th scope="col" className="py-3.5 px-5 text-[13px] font-medium text-[#4b55f6]">
                  Enterprise Hunter
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e7e9f0] text-[14px]">
              {COMPARE.map(([feature, local, enterprise]) => (
                <tr key={feature}>
                  <th scope="row" className="py-3.5 px-5 font-normal text-[#374151]">{feature}</th>
                  <td className="py-3.5 px-5 text-[#5d606e]">{local}</td>
                  <td className="py-3.5 px-5 font-medium text-[#0b0c10]">{enterprise}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Questions */}
      <section className="mt-16 pt-12 border-t border-[#e7e9f0] max-w-3xl">
        <h2 className="text-[22px] sm:text-[26px] font-normal text-[#0b0c10] tracking-[-0.03em] mb-6">
          Questions
        </h2>
        <div className="divide-y divide-[#e7e9f0] border-y border-[#e7e9f0]">
          {FAQS.map((f, idx) => (
            <details key={f.q} className="group py-5" open={idx === 0}>
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none">
                <h3 className="text-[15px] font-medium text-[#0b0c10]">{f.q}</h3>
                <ChevronRight className="w-4 h-4 text-[#5d606e] transition-transform group-open:rotate-90 shrink-0" />
              </summary>
              <p className="mt-3 text-[14.5px] text-[#5d606e] leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-3">
          <Link
            href="/signup"
            className="inline-flex items-center gap-1.5 bg-[#0b0c10] text-white text-[14px] font-medium px-5 py-2.5 rounded-[6px] hover:bg-black transition-colors"
          >
            Get started
            <ChevronRight className="w-4 h-4" />
          </Link>
          <Link
            href="/demo"
            className="inline-flex items-center gap-1.5 bg-white text-[#0b0c10] text-[14px] font-medium px-5 py-2.5 rounded-[6px] border border-[#d5d9e2] hover:border-[#0b0c10] transition-colors"
          >
            Talk to sales
          </Link>
        </div>
      </section>
    </Page>
  )
}
