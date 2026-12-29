import { Metadata } from 'next'
import Link from 'next/link'
import Page, { JsonLd } from '@/components/site/Page'
import { DEFAULT_OG_IMAGES } from '@/lib/site'

export const metadata: Metadata = {
  title: 'About | Applied AI & Procurement Intelligence',
  description:
    'Cogpite is an applied AI company in Kampala, Uganda turning fragmented public and enterprise records into actionable intelligence—today powering tender intelligence across East Africa.',
  openGraph: {
    title: 'About Cogpite',
    description:
      'Applied AI company in Kampala, Uganda turning fragmented public and enterprise records into actionable intelligence.',
    url: 'https://cogpite.com/about',
    images: DEFAULT_OG_IMAGES,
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
            Applied AI for Africa&apos;s{' '}
            <span className="text-[#6b8f71]">most complex</span> institutional data.
          </h1>
          
          <div className="prose prose-lg prose-slate max-w-none">
            <p className="text-[17px] text-[#555] leading-[1.8] font-light mb-8">
              Cogpite is an applied AI company based in Kampala, Uganda. We build software that reads fragmented public and
              enterprise records and turns them into structured, usable intelligence—so teams spend their time making decisions
              instead of hunting through documents.
            </p>

            <h2 className="text-[28px] font-normal text-[#111] mt-14 mb-5 tracking-tight">Procurement Intelligence Across East Africa</h2>
            <p className="text-[15px] text-[#666] leading-[1.8] font-light mb-6">
              Today, Cogpite powers <Link href="/ai-tender-intelligence" className="underline text-[#111]">AI tender and RFP intelligence</Link> for
              ICT and B2B firms operating across Uganda, Kenya, Rwanda, and Tanzania. Government and donor tenders are scattered
              across disconnected national portals (eGP 2.0 Uganda, e-GP Kenya, Umucyo Rwanda, NeST Tanzania), agency websites, and
              multilateral feeds. Teams lose 10+ hours every week manually checking portals and reading 100-page PDFs just to find
              out whether a bid fits their capabilities.
            </p>
            <p className="text-[15px] text-[#666] leading-[1.8] font-light mb-6">
              Our platform monitors official procurement sources daily, extracts scope, budget tier, required technology stack,
              complexity, and deadlines with AI, scores each tender against a company&apos;s profile, and delivers high-confidence
              matches via email, webhooks, and API before closing dates arrive.
            </p>

            <h2 className="text-[28px] font-normal text-[#111] mt-14 mb-5 tracking-tight">Built on Live Data</h2>
            <p className="text-[15px] text-[#666] leading-[1.8] font-light mb-6">
              We believe AI software earns trust through verifiable data, not hype. Our{' '}
              <Link href="/uganda-tenders" className="underline text-[#111]">country tender hubs</Link>,{' '}
              <Link href="/uganda-tenders/awarded" className="underline text-[#111]">awarded contracts explorer</Link>, and{' '}
              <Link href="/tools/tender-readiness-checker" className="underline text-[#111]">Tender Readiness Checker</Link> run on
              the same live procurement pipelines that power customer workspaces.
            </p>

            <h2 className="text-[28px] font-normal text-[#111] mt-14 mb-5 tracking-tight">Who We Are</h2>
            <p className="text-[15px] text-[#666] leading-[1.8] font-light mb-8">
              Cogpite was founded in Kampala, Uganda by Fred Mutabazi, a software engineer focused on data systems and applied AI.
              Whether you are a growing tech studio entering public procurement or a regional enterprise bidding across four
              countries, we build tools that put clear, structured intelligence in front of your team.
            </p>

            <div className="mt-14 flex flex-wrap items-center gap-4">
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
