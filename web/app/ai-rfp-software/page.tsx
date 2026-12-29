import type { Metadata } from 'next'
import Link from 'next/link'
import { Sparkles, SearchCheck, FileText, Gauge, Bell, Layers, CheckCircle2 } from 'lucide-react'
import Page, { JsonLd, CtaBox } from '@/components/site/Page'
import { DEFAULT_OG_IMAGES, SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'AI RFP Software for Government & B2B Bids',
  description:
    'Cogpite is AI RFP software built for government and donor bidding. Discover matching RFPs across East Africa, extract scope & tech stack with AI, and qualify faster.',
  alternates: { canonical: '/ai-rfp-software' },
  openGraph: {
    url: '/ai-rfp-software',
    title: 'AI RFP Software for Government & B2B Bids | Cogpite',
    description:
      'Purpose-built AI RFP software: automated portal discovery, AI requirement extraction, confidence match scoring, and real-time bid alerts.',
    images: DEFAULT_OG_IMAGES,
  },
}

const FEATURES = [
  {
    icon: SearchCheck,
    title: 'Upstream RFP discovery built in',
    text: 'Most enterprise RFP tools assume you already have the RFP PDF in hand. Cogpite continuously monitors eGP Uganda, e-GP Kenya, Umucyo Rwanda, NeST Tanzania, and donor portals so your team never misses a bid window.',
  },
  {
    icon: FileText,
    title: 'Instant AI RFP document extraction',
    text: 'Automatically extracts the issuing agency, submission deadline, budget tier, required technology stack, complexity, language, and plain-English scope summary from every notice.',
  },
  {
    icon: Gauge,
    title: 'Confidence scoring for fast go/no-go',
    text: 'Scores every RFP against your capabilities so bid managers and technical leads focus on high-probability contracts instead of reading 80-page documents that do not fit.',
  },
  {
    icon: Bell,
    title: 'Real-time alerts & deadline tracking',
    text: 'Set keyword, country, and budget-tier rules for email and webhook alerts, save active bids in a shared workspace, and keep closing dates visible across your whole team.',
  },
  {
    icon: Layers,
    title: 'Transparent SaaS pricing ($99–$499/mo)',
    text: 'Built for growing ICT firms and mid-sized bid teams—not five-figure annual enterprise lock-ins. Start on Local Scout ($99/mo) or scale across East Africa on Enterprise Hunter ($499/mo).',
  },
]

const COMPARE: [string, string, string][] = [
  ['Primary focus', 'Proposal answer library & questionnaire drafting (e.g., Loopio, Responsive, 1up, AutogenAI)', 'Automated RFP discovery, AI requirement extraction, match scoring & real-time alerts'],
  ['Government portal monitoring', 'Not included — you source tenders manually', 'Monitors eGP Uganda, e-GP Kenya, Umucyo Rwanda, NeST Tanzania & donor portals daily'],
  ['East African public-sector fit', 'Built primarily for US/EU enterprise SaaS sales', 'Purpose-built for East African public & donor ICT procurement'],
  ['Pricing model', 'Typically $15,000–$50,000+/year annual enterprise contracts', 'Transparent monthly plans: $99/mo (Local Scout) or $499/mo (Enterprise Hunter)'],
]

const FAQS = [
  {
    q: 'What is AI RFP software?',
    a: 'AI RFP software uses artificial intelligence to automate parts of the Request for Proposal lifecycle—from discovering relevant public or donor RFPs and extracting mandatory requirements, budgets, and deadlines, to scoring bid fit and alerting your team before closing dates.',
  },
  {
    q: 'How does Cogpite compare to Loopio, Responsive, 1up, or AutogenAI?',
    a: 'Tools like Loopio, Responsive, 1up, and AutogenAI focus on maintaining internal answer libraries for enterprise security questionnaires and proposal drafting, usually under annual five-figure contracts. Cogpite focuses on upstream RFP intelligence for ICT and B2B firms bidding in East Africa: finding matching government and donor RFPs automatically across Uganda, Kenya, Rwanda, and Tanzania, extracting tech stack and budget tiers with AI, and alerting your team at $99–$499/month.',
  },
  {
    q: 'Who is Cogpite AI RFP software built for?',
    a: 'Software development firms, systems integrators, cybersecurity and cloud providers, hardware resellers, and B2B bid managers competing for government and donor contracts in Uganda, Kenya, Rwanda, and Tanzania.',
  },
]

export default function AiRfpSoftwarePage() {
  const url = `${SITE.url}/ai-rfp-software`
  return (
    <Page wide crumbs={[{ name: 'Home', href: '/' }, { name: 'AI RFP Software', href: '/ai-rfp-software' }]}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: 'Cogpite',
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web',
          url,
          publisher: { '@id': `${SITE.url}/#organization` },
          featureList: FEATURES.map((f) => f.title),
          offers: { '@type': 'AggregateOffer', lowPrice: 99, highPrice: 499, priceCurrency: 'USD', offerCount: 2 },
          description:
            'AI RFP software for government and donor procurement: automated tender discovery, AI document extraction, match scoring, and real-time alerts.',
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

      <header className="max-w-3xl mb-14">
        <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.16em] text-[#477a56] mb-3">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          AI RFP Software
        </p>
        <h1 className="text-[34px] md:text-[52px] font-light text-[#111] leading-[1.1] tracking-[-0.02em] mb-5">
          AI RFP software that finds, reads, and qualifies tenders for you
        </h1>
        <p className="text-[16px] md:text-[18px] text-slate-600 font-light leading-relaxed mb-7">
          Stop losing hours hunting across government portals and skimming 80-page RFPs. Cogpite combines automated tender discovery
          with AI requirement extraction and match scoring so your team bids faster and wins more contracts.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/signup?source=ai_rfp_software"
            className="bg-[#111] text-white text-[14px] font-medium px-6 py-3 rounded-[10px] hover:bg-black transition-colors"
          >
            Create your account
          </Link>
          <Link
            href="/demo"
            className="bg-white text-[#111] text-[14px] font-medium px-6 py-3 rounded-[10px] border border-[#d4d4d4] hover:border-[#999] transition-colors"
          >
            Book a live demo
          </Link>
          <Link href="/pricing" className="text-[14px] text-[#477a56] font-medium hover:underline px-2">
            See pricing ($99–$499/mo) →
          </Link>
        </div>
      </header>

      <section className="mb-16">
        <h2 className="text-[24px] md:text-[30px] font-light text-[#111] tracking-tight mb-6">
          Why bid teams choose Cogpite over generic RFP tools
        </h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="bg-[#f6f6f6] rounded-2xl p-6">
              <div className="w-10 h-10 bg-[#6b8f71]/10 rounded-xl flex items-center justify-center mb-4 text-[#477a56]">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-[17px] font-semibold text-[#111] mb-2">{title}</h3>
              <p className="text-[14px] text-slate-600 leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-16">
        <h2 className="text-[24px] md:text-[30px] font-light text-[#111] tracking-tight mb-3">
          Cogpite vs. enterprise RFP response software
        </h2>
        <p className="text-[15px] text-slate-600 mb-6 max-w-2xl">
          How Cogpite compares with US/EU proposal-library suites like Loopio, Responsive, 1up, and AutogenAI when your priority is
          winning government and donor tenders in East Africa.
        </p>
        <div className="table-wrap">
          <table className="compare">
            <thead>
              <tr>
                <th>Dimension</th>
                <th>Enterprise RFP response tools</th>
                <th>Cogpite AI RFP Software</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map(([dim, ent, cog]) => (
                <tr key={dim}>
                  <th scope="row">{dim}</th>
                  <td>{ent}</td>
                  <td className="font-medium text-[#111]">
                    <span className="inline-flex items-start gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#477a56] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{cog}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mb-16 max-w-3xl">
        <h2 className="text-[24px] md:text-[30px] font-light text-[#111] tracking-tight mb-6">
          Frequently asked questions
        </h2>
        <div className="space-y-6">
          {FAQS.map((f) => (
            <div key={f.q} className="border-b border-slate-200 pb-5">
              <h3 className="text-[17px] font-semibold text-[#111] mb-2">{f.q}</h3>
              <p className="text-[15px] text-slate-600 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-6">
        <h2 className="text-[20px] font-semibold text-[#111] tracking-tight mb-4">Related resources</h2>
        <div className="flex flex-wrap gap-3 text-[14px]">
          <Link href="/ai-tender-intelligence" className="rounded-lg border border-slate-200 px-4 py-2 hover:border-slate-400">
            AI Tender Intelligence Platform
          </Link>
          <Link href="/blog/best-tender-alert-platforms-east-africa" className="rounded-lg border border-slate-200 px-4 py-2 hover:border-slate-400">
            Best Tender Alert Platforms in East Africa (2026)
          </Link>
          <Link href="/blog/ai-tender-intelligence-software-guide" className="rounded-lg border border-slate-200 px-4 py-2 hover:border-slate-400">
            AI Tools for Government Tenders: Buyer Guide
          </Link>
          <Link href="/features" className="rounded-lg border border-slate-200 px-4 py-2 hover:border-slate-400">
            Full Feature List
          </Link>
        </div>
      </section>

      <CtaBox
        title="Put AI RFP software to work on your pipeline"
        text="Create your Cogpite workspace to monitor government and donor portals automatically, extract RFP requirements with AI, and receive matching bid alerts."
      />
    </Page>
  )
}
