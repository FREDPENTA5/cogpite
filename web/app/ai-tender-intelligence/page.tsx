import type { Metadata } from 'next'
import Link from 'next/link'
import { Sparkles, Radar, FileSearch, Target, BellRing, BarChart3, Code2, CheckCircle2 } from 'lucide-react'
import Page, { JsonLd, CtaBox } from '@/components/site/Page'
import { DEFAULT_OG_IMAGES, SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'AI Tender Intelligence & RFP Software',
  description:
    'Cogpite is an AI-powered tender and RFP intelligence platform. Automatically discover government and donor tenders, extract requirements with AI, and qualify bids faster.',
  alternates: { canonical: '/ai-tender-intelligence' },
  openGraph: {
    url: '/ai-tender-intelligence',
    title: 'AI Tender Intelligence & RFP Software | Cogpite',
    description:
      'Discover government and donor tenders automatically, extract scope, tech stack and deadlines with AI, and receive high-confidence match alerts.',
    images: DEFAULT_OG_IMAGES,
  },
}

const CAPABILITIES = [
  {
    icon: Radar,
    title: 'Automated multi-portal discovery',
    text: 'Continuously monitors public procurement portals including eGP Uganda (PPDA), e-GP Kenya (PPRA), Umucyo Rwanda (RPPA), NeST Tanzania (PPRA), and multilateral donor feeds.',
  },
  {
    icon: FileSearch,
    title: 'AI tender & RFP document extraction',
    text: 'Reads long bidding notices and extracts the issuing agency, submission deadline, budget tier, required technology stack, complexity, language, and a concise plain-English summary.',
  },
  {
    icon: Target,
    title: 'Match scoring & go/no-go qualification',
    text: 'Scores each opportunity against your firm’s capabilities and categories so business development and pre-sales teams focus only on winnable tenders.',
  },
  {
    icon: BellRing,
    title: 'Real-time email & webhook alerts',
    text: 'Define custom alert rules by country, keyword, budget tier, or deadline so new matching RFPs reach your team within hours of publication.',
  },
  {
    icon: BarChart3,
    title: 'Pipeline & market analytics',
    text: 'Track volume by country, sector, technology stack, and complexity—plus awarded contract intelligence—to guide where your team invests bid effort.',
  },
  {
    icon: Code2,
    title: 'Team workspaces & API access',
    text: 'Collaborate across bid managers and technical leads in shared workspaces, or stream matched tenders directly into your CRM via API on Enterprise Hunter.',
  },
]

const COMPARISON: [string, string, string, string][] = [
  ['Portal monitoring', 'Manual tab checking every morning', 'None — you must find and paste PDFs', 'Automated multi-portal tracking daily'],
  ['RFP requirement extraction', 'Hours of manual PDF reading', 'Ad-hoc prompts, inconsistent format', 'Structured AI extraction (scope, stack, budget, deadline)'],
  ['Relevance & match scoring', 'Subjective guesswork', 'No persistent company profile', 'Automated match confidence scoring'],
  ['Deadline & alert rules', 'Spreadsheets & calendar reminders', 'None', 'Saved tenders, deadline tracking & real-time alerts'],
  ['Team workflow & CRM sync', 'Email forwards', 'Single-user chat', 'Shared workspaces + API & webhooks'],
]

const FAQS = [
  {
    q: 'What is an AI tender intelligence platform?',
    a: 'An AI tender intelligence platform automates how B2B and ICT firms discover, read, qualify, and track government and donor tenders. Instead of manually checking procurement portals and reading every notice line by line, the platform aggregates notices, uses AI to extract scope, budget tier, tech stack, and deadlines, and alerts your team to high-fit opportunities.',
  },
  {
    q: 'How is Cogpite different from using a general AI chatbot for RFPs?',
    a: 'General AI chatbots cannot continuously monitor government procurement portals, alert you when a new tender drops, track deadlines across a team workspace, or score opportunities against saved rules. Cogpite combines automated procurement portal discovery with structured AI extraction and real-time alerts in one workflow.',
  },
  {
    q: 'Which procurement portals and markets does Cogpite cover?',
    a: 'Cogpite monitors public and donor procurement across Uganda (eGP / PPDA), Kenya (e-GP / PPRA), Rwanda (Umucyo / RPPA), and Tanzania (NeST / PPRA), alongside multilateral opportunities such as World Bank tenders.',
  },
  {
    q: 'How quickly can our team get started?',
    a: 'Create an account in under two minutes, select your target countries and alert rules, and start receiving matched tenders. Plans start at $99/month for Local Scout (1 country) and $499/month for Enterprise Hunter (all 4 markets, AI extraction, real-time alerts, and API access).',
  },
]

export default function AiTenderIntelligencePage() {
  const url = `${SITE.url}/ai-tender-intelligence`
  return (
    <Page wide crumbs={[{ name: 'Home', href: '/' }, { name: 'AI Tender Intelligence', href: '/ai-tender-intelligence' }]}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: 'Cogpite',
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web',
          url,
          publisher: { '@id': `${SITE.url}/#organization` },
          featureList: CAPABILITIES.map((c) => c.title),
          offers: { '@type': 'AggregateOffer', lowPrice: 99, highPrice: 499, priceCurrency: 'USD', offerCount: 2 },
          description:
            'AI-powered tender and RFP intelligence platform for discovering, analyzing, and qualifying government and donor tenders.',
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
          AI RFP &amp; Tender Intelligence Platform
        </p>
        <h1 className="text-[34px] md:text-[52px] font-light text-[#111] leading-[1.1] tracking-[-0.02em] mb-5">
          The AI tool for government tenders and RFPs
        </h1>
        <p className="text-[16px] md:text-[18px] text-slate-600 font-light leading-relaxed mb-7">
          Cogpite is purpose-built AI procurement intelligence software. It monitors government and donor portals continuously, reads
          every tender with AI to extract requirements, budget tier, and tech stack, and delivers high-confidence matches straight to
          your bid team.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/signup?source=ai_tender_intelligence"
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
            View pricing →
          </Link>
        </div>
      </header>

      <section className="mb-16">
        <h2 className="text-[24px] md:text-[30px] font-light text-[#111] tracking-tight mb-6">
          What Cogpite’s AI tender engine automates
        </h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CAPABILITIES.map(({ icon: Icon, title, text }) => (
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
          Manual portal hunting vs. generic AI vs. Cogpite
        </h2>
        <p className="text-[15px] text-slate-600 mb-6 max-w-2xl">
          Generic chat tools only work after you manually find and upload a tender PDF. Cogpite automates the entire front end of
          your bidding pipeline.
        </p>
        <div className="table-wrap">
          <table className="compare">
            <thead>
              <tr>
                <th>Workflow stage</th>
                <th>Manual checking</th>
                <th>Generic AI chatbot</th>
                <th>Cogpite AI Platform</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map(([stage, manual, generic, cogpite]) => (
                <tr key={stage}>
                  <th scope="row">{stage}</th>
                  <td>{manual}</td>
                  <td>{generic}</td>
                  <td className="font-medium text-[#111]">
                    <span className="inline-flex items-start gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#477a56] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{cogpite}</span>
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
        <h2 className="text-[20px] font-semibold text-[#111] tracking-tight mb-4">Explore more</h2>
        <div className="flex flex-wrap gap-3 text-[14px]">
          <Link href="/blog/ai-tender-intelligence-software-guide" className="rounded-lg border border-slate-200 px-4 py-2 hover:border-slate-400">
            AI Tools for Government Tenders: Buyer Guide
          </Link>
          <Link href="/features" className="rounded-lg border border-slate-200 px-4 py-2 hover:border-slate-400">
            Full Feature List
          </Link>
          <Link href="/uganda-tenders" className="rounded-lg border border-slate-200 px-4 py-2 hover:border-slate-400">
            Uganda Tenders
          </Link>
          <Link href="/kenya-tenders" className="rounded-lg border border-slate-200 px-4 py-2 hover:border-slate-400">
            Kenya Tenders
          </Link>
          <Link href="/rwanda-tenders" className="rounded-lg border border-slate-200 px-4 py-2 hover:border-slate-400">
            Rwanda Tenders
          </Link>
          <Link href="/tanzania-tenders" className="rounded-lg border border-slate-200 px-4 py-2 hover:border-slate-400">
            Tanzania Tenders
          </Link>
        </div>
      </section>

      <CtaBox
        title="Ready to put AI on your tender pipeline?"
        text="Create a Cogpite account to monitor government and donor portals automatically, extract RFP requirements with AI, and never miss a matching bid."
      />
    </Page>
  )
}
