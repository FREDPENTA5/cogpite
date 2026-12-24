import type { Metadata } from 'next'
import Page, { JsonLd, CtaBox } from '@/components/site/Page'
import PricingSection from '@/components/pricing/PricingSection'
import { PLANS, SITE } from '@/lib/site'
import { ChevronRight } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Pricing: Local Scout $99 and Enterprise Hunter $499 a month',
  description:
    'Cogpite pricing for East Africa tender intelligence: Local Scout ($99/mo or UGX 365,000) and Enterprise Hunter ($499/mo or UGX 1,850,000). Pay by card or Mobile Money.',
  alternates: { canonical: '/pricing' },
  openGraph: {
    url: '/pricing',
    title: 'Cogpite pricing',
    description: 'Local Scout $99/month. Enterprise Hunter $499/month. Pay with USD cards or MTN & Airtel Mobile Money.',
  },
}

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
    a: 'You can pay monthly in USD with Visa or Mastercard via Bachs, or pay in Uganda Shillings with MTN MoMo and Airtel Money via MarzPay directly from Settings > Billing.',
  },
  {
    q: 'Can I upgrade or cancel anytime?',
    a: 'Yes. Start on Local Scout and upgrade to Enterprise Hunter whenever you expand into more East African markets or need unlimited seats and AI extraction. Card subscriptions can be managed or canceled anytime from your billing portal.',
  },
  {
    q: 'Do you offer a live demo before I pay?',
    a: `Yes. Book a short demo and we will walk you through live tenders matching your firm's stack. You can also email ${SITE.email}.`,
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

      <header className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
        <span className="inline-flex items-center px-3 py-1 rounded-full text-[12px] font-medium bg-[#f1f3f6] text-[#374151] mb-4">
          Simple, predictable pricing
        </span>
        <h1 className="text-[32px] sm:text-[42px] md:text-[52px] font-medium text-[#111827] leading-[1.08] tracking-[-0.03em] mb-4">
          One won tender pays for years of Cogpite.
        </h1>
        <p className="text-[15px] sm:text-[17px] text-[#6b7280] leading-relaxed">
          Two clear plans built for East African ICT firms. Pay in USD with cards or in UGX with MTN MoMo &amp; Airtel Money.
        </p>
      </header>

      <PricingSection />

      {/* Clean Comparison Table */}
      <section className="max-w-4xl mx-auto mt-20">
        <h2 className="text-[22px] sm:text-[28px] font-medium text-[#111827] tracking-[-0.02em] mb-6">
          Compare plans
        </h2>
        <div className="rounded-2xl border border-[#e6e8ec] bg-white overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[540px]">
            <thead>
              <tr className="border-b border-[#e6e8ec] bg-[#f8f9fb]">
                <th scope="col" className="py-3.5 px-5 text-[12px] font-semibold uppercase tracking-wider text-[#6b7280]">
                  Feature
                </th>
                <th scope="col" className="py-3.5 px-5 text-[13px] font-semibold text-[#111827]">
                  Local Scout
                </th>
                <th scope="col" className="py-3.5 px-5 text-[13px] font-semibold text-[#2563eb]">
                  Enterprise Hunter
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f3f6] text-[14px]">
              {COMPARE.map(([feature, local, enterprise]) => (
                <tr key={feature} className="hover:bg-[#fafbfc]">
                  <th scope="row" className="py-3.5 px-5 font-medium text-[#374151]">
                    {feature}
                  </th>
                  <td className="py-3.5 px-5 text-[#6b7280]">{local}</td>
                  <td className="py-3.5 px-5 font-medium text-[#111827]">{enterprise}</td>
                </tr>
              ))}
              <tr className="bg-[#f8f9fb] font-medium">
                <th scope="row" className="py-4 px-5 text-[#111827]">Monthly price</th>
                <td className="py-4 px-5 text-[#111827] tabular-nums">$99/mo · UGX 365k</td>
                <td className="py-4 px-5 text-[#2563eb] tabular-nums">$499/mo · UGX 1.85M</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Accordion FAQs */}
      <section className="max-w-3xl mx-auto mt-20">
        <h2 className="text-[22px] sm:text-[28px] font-medium text-[#111827] tracking-[-0.02em] mb-6">
          Pricing questions
        </h2>
        <div className="divide-y divide-[#e6e8ec] border-y border-[#e6e8ec]">
          {FAQS.map((f, idx) => (
            <details key={f.q} className="group py-5" open={idx === 0}>
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none">
                <h3 className="text-[15.5px] font-medium text-[#111827]">{f.q}</h3>
                <ChevronRight className="w-4 h-4 text-[#9ca3af] transition-transform group-open:rotate-90 flex-shrink-0" />
              </summary>
              <p className="mt-3 text-[14.5px] text-[#4b5563] leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
        <CtaBox
          title="Not sure which plan fits your team?"
          text="Book a 15-minute walkthrough and we will show you live tenders matching your firm before you subscribe."
        />
      </section>
    </Page>
  )
}
