import type { Metadata } from 'next'
import Link from 'next/link'
import { Search, FileText, Target, Bell, Bookmark, BarChart3, Users, Code2 } from 'lucide-react'
import Page, { JsonLd, CtaBox } from '@/components/site/Page'
import { DEFAULT_OG_IMAGES, SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'AI Tender & RFP Intelligence Software',
  description:
    'AI-powered tender & RFP intelligence software: automated portal monitoring, AI document extraction, match scoring, real-time alerts, pipeline analytics & API.',
  alternates: { canonical: '/features' },
  openGraph: {
    url: '/features',
    title: 'AI Tender & RFP Intelligence Software | Cogpite',
    description: 'Automated tender discovery, AI document extraction, match scoring and alerts for B2B and ICT bid teams.',
    images: DEFAULT_OG_IMAGES,
  },
}

const FEATURES = [
  {
    icon: Search,
    title: 'Tender discovery across East Africa',
    text: 'Cogpite collects tenders from official procurement sources such as PPDA in Uganda, PPRA in Kenya, RPPA in Rwanda and PPRA in Tanzania, plus donor-funded opportunities. New notices land in one searchable feed instead of a dozen browser tabs.',
    link: { href: '/blog/how-to-find-ict-tenders-in-uganda', label: 'Where ICT tenders are published' },
  },
  {
    icon: FileText,
    title: 'AI reads the tender document for you',
    text: 'For each tender, Cogpite pulls out the issuing agency, deadline, budget range and tier, required technology stack, complexity, languages required and a plain summary. You see in seconds what used to take an afternoon of PDF reading.',
  },
  {
    icon: Target,
    title: 'Match scoring and categories',
    text: 'Tenders are tagged by category and scored with a confidence rating, so the ones that fit your capabilities rise to the top and the rest stay out of your way.',
    link: { href: '/blog/qualify-a-government-tender-in-30-minutes', label: 'How to qualify a tender in 30 minutes' },
  },
  {
    icon: Bell,
    title: 'Alert rules',
    text: 'Save the searches that matter, by keyword, country, budget tier or deadline, and get notified when a new tender matches. Local Scout includes 3 alert rules; Enterprise Hunter has no limit.',
  },
  {
    icon: Bookmark,
    title: 'Saved tenders and deadline tracking',
    text: 'Bookmark the tenders you are pursuing and keep their deadlines in view, so nothing slips while your team prepares the bid.',
  },
  {
    icon: BarChart3,
    title: 'Pipeline analytics',
    text: 'See where opportunities are coming from: tenders by country, category, technology stack and complexity, so you know which markets deserve your bid budget.',
  },
  {
    icon: Users,
    title: 'Workspaces for your team',
    text: 'Invite colleagues into a shared workspace with owner, admin and member roles, so business development and technical leads work from the same list.',
  },
  {
    icon: Code2,
    title: 'API access',
    text: 'Enterprise Hunter includes API access, so you can pull matched tenders into your CRM or internal tools.',
  },
]

export default function FeaturesPage() {
  return (
    <Page wide crumbs={[{ name: 'Home', href: '/' }, { name: 'Features', href: '/features' }]}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: 'Cogpite',
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web',
          url: `${SITE.url}/features`,
          publisher: { '@id': `${SITE.url}/#organization` },
          featureList: FEATURES.map((f) => f.title),
          offers: { '@type': 'AggregateOffer', lowPrice: 99, highPrice: 499, priceCurrency: 'USD', offerCount: 2 },
        }}
      />
      <header className="max-w-2xl mb-14">
        <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#477a56] mb-3">AI tender &amp; RFP intelligence platform</p>
        <h1 className="text-[34px] md:text-[52px] font-light text-[#111] leading-[1.1] tracking-[-0.02em] mb-5">
          AI software built to find and qualify tenders faster
        </h1>
        <p className="text-[16px] md:text-[17px] text-slate-500 font-light leading-relaxed mb-6">
          Cogpite automates tender discovery and RFP qualification for ICT firms in Uganda, Kenya, Rwanda and Tanzania: monitoring
          procurement portals, reading tender documents with AI, and flagging the bids your team can win.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/signup?source=features_top" className="bg-[#111] text-white text-[14px] font-medium px-5 py-2.5 rounded-[10px] hover:bg-black transition-colors">
            Create your account
          </Link>
          <Link href="/ai-tender-intelligence" className="text-[14px] font-medium text-[#477a56] hover:underline">
            How our AI tender engine works →
          </Link>
        </div>
      </header>

      <div className="grid md:grid-cols-2 gap-5">
        {FEATURES.map(({ icon: Icon, title, text, link }) => (
          <section key={title} className="bg-[#f6f6f6] rounded-2xl p-7">
            <div className="w-11 h-11 bg-[#6b8f71]/10 rounded-xl flex items-center justify-center mb-5 text-[#6b8f71]">
              <Icon className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="text-[18px] font-semibold text-[#111] mb-2 tracking-tight">{title}</h2>
            <p className="text-[15px] text-slate-600 leading-relaxed">{text}</p>
            {link && (
              <Link href={link.href} className="inline-block mt-4 text-[14px] text-[#477a56] hover:underline">
                {link.label}
              </Link>
            )}
          </section>
        ))}
      </div>

      <section className="mt-20 grid md:grid-cols-[1fr_1.2fr] gap-10 items-center">
        <div>
          <h2 className="text-[26px] md:text-[32px] font-normal tracking-tight mb-4">One dashboard for the whole pipeline</h2>
          <p className="text-[15px] text-slate-600 leading-relaxed mb-5">
            Search, filter, open a tender to see the extracted details, save it and move on. Plans start at $99 a month.
          </p>
          <Link href="/pricing" className="text-[14px] text-[#477a56] hover:underline">See pricing</Link>
        </div>
        <div className="rounded-2xl bg-white p-2 shadow-[0_8px_30px_rgb(0,0,0,0.06)] ring-1 ring-black/[0.04]">
          <img src="/screenshots/dashboard-detail.png" alt="Cogpite dashboard showing a tender with its extracted budget, tech stack and deadline" className="w-full rounded-xl" loading="lazy" />
        </div>
      </section>

      <div className="max-w-3xl">
        <CtaBox />
      </div>
    </Page>
  )
}
