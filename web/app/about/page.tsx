import { Metadata } from 'next'
import Link from 'next/link'
import Page, { JsonLd } from '@/components/site/Page'

export const metadata: Metadata = {
  title: 'About — African Applied AI & Tender Intelligence',
  description:
    'Cogpite is an applied AI company built in Kampala, Uganda. Our first product brings AI tender and RFP intelligence to ICT firms across Uganda, Kenya, Rwanda, and Tanzania.',
  openGraph: {
    title: 'About Cogpite — Applied AI & Tender Intelligence',
    description:
      'Applied AI company built in Kampala, Uganda — starting with AI tender and RFP intelligence across East Africa.',
    url: 'https://cogpite.com/about',
  },
  alternates: { canonical: 'https://cogpite.com/about' },
}

export default function AboutPage() {
  return (
    <Page crumbs={[{ name: 'Home', href: '/' }, { name: 'About', href: '/about' }]}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          url: 'https://cogpite.com/about',
          mainEntity: {
            '@id': 'https://cogpite.com/#organization',
            '@type': 'Organization',
            name: 'Cogpite',
            founder: { '@type': 'Person', name: 'Fred Mutabazi', jobTitle: 'Founder and CEO' },
          },
        }}
      />
          <h1 className="text-[42px] md:text-[56px] font-light text-[#111] leading-[1.08] tracking-[-0.02em] mb-8">
            Building Africa&apos;s flagship{' '}
            <span className="text-[#6b8f71]">applied AI</span> company.
          </h1>
          
          <div className="prose prose-lg prose-slate max-w-none">
            <p className="text-[17px] text-[#555] leading-[1.8] font-light mb-8">
              Cogpite is an applied AI company founded in Kampala, Uganda, building vertical intelligence infrastructure for high-value
              enterprise and public-sector workflows across Africa. Our mission is to turn the continent&apos;s most fragmented,
              unstructured institutional data into software that gives African businesses an unfair operational advantage.
            </p>

            <h2 className="text-[28px] font-normal text-[#111] mt-14 mb-5 tracking-tight">Why We Started With Public &amp; Donor Procurement</h2>
            <p className="text-[15px] text-[#666] leading-[1.8] font-light mb-6">
              Every great applied AI company starts with one painful, high-stakes data problem. Across Uganda, Kenya, Rwanda, and
              Tanzania, billions of dollars in government and donor contracts are published across disconnected national portals
              (eGP 2.0 Uganda, e-GP Kenya, Umucyo Rwanda, NeST Tanzania), agency websites, and multilateral channels. Capable ICT
              firms lose 10+ hours every week manually checking portals and reading 100-page PDFs—and still miss half the bids they
              could win.
            </p>

            <h2 className="text-[28px] font-normal text-[#111] mt-14 mb-5 tracking-tight">Our First Product: AI Tender &amp; RFP Intelligence</h2>
            <p className="text-[15px] text-[#666] leading-[1.8] font-light mb-6">
              Our entry product—<Link href="/ai-tender-intelligence" className="underline text-[#111]">Cogpite AI Tender Intelligence</Link>—automates
              upstream discovery and qualification across East Africa. Our AI engine monitors official procurement portals daily,
              parses bidding documents to extract scope, budget tier, required technology stack, complexity, and deadlines, scores
              each tender against a firm&apos;s profile, and delivers real-time email, webhook, and API alerts before deadlines close.
            </p>
            <p className="text-[15px] text-[#666] leading-[1.8] font-light mb-6">
              Procurement intelligence is our first beachhead—not our ceiling. By structuring East Africa&apos;s public-sector tender
              and contract-award data first, we are building the proprietary data layer and enterprise distribution to power the next
              generation of AI workflows across African institutions and businesses.
            </p>

            <h2 className="text-[28px] font-normal text-[#111] mt-14 mb-5 tracking-tight">Who We Are</h2>
            <p className="text-[15px] text-[#666] leading-[1.8] font-light mb-6">
              Cogpite is built in Kampala, Uganda by founder and CEO Fred Mutabazi, a software engineer focused on data systems and
              applied AI. Our <Link href="/uganda-tenders" className="underline text-[#111]">country tender hubs</Link>,{' '}
              <Link href="/uganda-tenders/awarded" className="underline text-[#111]">awarded contracts explorer</Link>, and{' '}
              <Link href="/tools/tender-readiness-checker" className="underline text-[#111]">Tender Readiness Checker</Link> come
              directly from the live data pipelines powering the platform.
            </p>

            <div className="mt-16 flex flex-wrap items-center gap-4">
              <Link href="/signup?source=about" className="bg-[#111] text-white font-normal text-[14px] px-6 py-[11px] rounded-[10px] hover:bg-black transition-colors">
                Create your account
              </Link>
              <Link href="/ai-rfp-software" className="text-[14px] font-normal text-[#477a56] hover:underline">
                Explore AI RFP Software →
              </Link>
              <Link href="/" className="text-[14px] font-normal text-[#444] hover:text-black transition-colors">
                ← Back to Home
              </Link>
            </div>
          </div>
    </Page>
  )
}
