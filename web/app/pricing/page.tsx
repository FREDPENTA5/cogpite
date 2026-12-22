import type { Metadata } from 'next'
import Link from 'next/link'
import { CheckCircle2 } from 'lucide-react'
import Page, { JsonLd, CtaBox } from '@/components/site/Page'
import { PLANS, SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Pricing: Local Scout $99 and Hunter $499 a month',
  description:
    'Cogpite pricing for East Africa tender alerts: Local Scout ($99/mo, 1 country) and Enterprise Hunter ($499/mo, all 4 markets with AI extraction).',
  alternates: { canonical: '/pricing' },
  openGraph: { url: '/pricing', title: 'Cogpite pricing', description: 'Local Scout $99/month. Enterprise Hunter $499/month.' },
}

const COMPARE: [string, string, string][] = [
  ['Countries covered', 'One', 'Uganda, Kenya, Rwanda, Tanzania'],
  ['Alert rules', '3', 'Unlimited'],
  ['Team seats', '2', 'Unlimited'],
  ['Saved tenders', '50', 'Unlimited'],
  ['AI extraction (tech stack, budget tier, complexity)', 'No', 'Yes'],
  ['Real-time email and webhook alerts', 'No', 'Yes'],
  ['API access', 'No', 'Yes'],
  ['Priority support', 'No', 'Yes'],
]

const FAQS = [
  {
    q: 'How much does Cogpite cost?',
    a: 'Local Scout costs $99 a month and covers one country with 3 alert rules, 2 team seats and up to 50 saved tenders. Enterprise Hunter costs $499 a month and covers Uganda, Kenya, Rwanda and Tanzania with AI extraction, unlimited alerts, unlimited seats and API access.',
  },
  {
    q: 'How is billing handled?',
    a: 'Pay monthly by card in US dollars through Bachs, or pay in Ugandan shillings with MTN Mobile Money and Airtel Money through MarzPay. You can upgrade, renew or manage your subscription from the billing page in your dashboard.',
  },
  {
    q: 'Can I change plans later?',
    a: 'Yes. Start on Local Scout and upgrade to Enterprise Hunter when you want more countries, more alerts or more seats.',
  },
  {
    q: 'Do you offer a demo before I pay?',
    a: `Yes. Book a demo and we will walk you through live tenders that match your firm. You can also email ${SITE.email}.`,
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

      <header className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
        <h1 className="text-[34px] md:text-[52px] font-light text-[#111] leading-[1.1] tracking-[-0.02em] mb-4">Simple pricing</h1>
        <p className="text-[16px] md:text-[17px] text-slate-500 font-light leading-relaxed">
          Two plans, billed monthly in US dollars. Pick the one that matches how many markets you bid in.
        </p>
      </header>

      <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        {PLANS.map((p, i) => {
          const dark = i === 1
          return (
            <section
              key={p.id}
              className={`rounded-3xl p-7 md:p-9 flex flex-col ${dark ? 'bg-slate-900 text-white shadow-[0_20px_50px_rgba(15,23,42,0.25)]' : 'bg-white ring-1 ring-slate-900/10'}`}
            >
              <h2 className="text-xl font-bold tracking-tight mb-1">{p.name}</h2>
              <p className={`text-sm mb-6 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{p.blurb}</p>
              <p className="mb-7">
                <span className="text-5xl font-extrabold tracking-tighter">${p.price}</span>
                <span className={`text-base ml-1 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>/month</span>
              </p>
              <ul className="space-y-3.5 mb-9 flex-1 text-[14px]">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-3">
                    <CheckCircle2 className={`w-5 h-5 flex-shrink-0 ${dark ? 'text-emerald-400' : 'text-[#6b8f71]'}`} />
                    <span className={dark ? 'text-slate-200' : 'text-slate-700'}>{f}</span>
                  </li>
                ))}
              </ul>
              <Link
                href={p.href}
                className={`block text-center font-semibold rounded-full py-3 ${dark ? 'bg-white text-slate-900 hover:bg-slate-100' : 'bg-slate-900 text-white hover:bg-black'}`}
              >
                {p.cta}
              </Link>
            </section>
          )
        })}
      </div>

      <section className="max-w-4xl mx-auto mt-20">
        <h2 className="text-[24px] md:text-[30px] font-normal tracking-tight mb-6">Compare plans</h2>
        <div className="table-wrap">
          <table className="compare">
            <thead>
              <tr>
                <th scope="col">Feature</th>
                <th scope="col">Local Scout</th>
                <th scope="col">Enterprise Hunter</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map(([f, a, b]) => (
                <tr key={f}>
                  <th scope="row">{f}</th>
                  <td>{a}</td>
                  <td>{b}</td>
                </tr>
              ))}
              <tr>
                <th scope="row">Price</th>
                <td>$99 per month</td>
                <td>$499 per month</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="max-w-3xl mx-auto mt-20">
        <h2 className="text-[24px] md:text-[30px] font-normal tracking-tight mb-4">Pricing questions</h2>
        <div className="divide-y divide-slate-100">
          {FAQS.map((f) => (
            <div key={f.q} className="py-5">
              <h3 className="text-[16px] font-semibold mb-2">{f.q}</h3>
              <p className="text-[15px] text-slate-600 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
        <CtaBox title="Not sure which plan fits?" text="Book a short demo and we will show you live tenders that match your firm before you pay." />
      </section>
    </Page>
  )
}
