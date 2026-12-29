import type { Metadata } from 'next'
import Link from 'next/link'
import Page from '@/components/site/Page'
import RequestForm from '@/components/site/RequestForm'
import { DEFAULT_OG_IMAGES } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Book a Live Demo: AI Tender & RFP Platform',
  description:
    'Book a Cogpite demo and see live government and donor ICT tenders matching your firm in Uganda, Kenya, Rwanda, or Tanzania before subscribing.',
  alternates: { canonical: '/demo' },
  openGraph: { url: '/demo', title: 'Book a Live Demo: AI Tender & RFP Platform | Cogpite', images: DEFAULT_OG_IMAGES },
}

export default function DemoPage() {
  return (
    <Page crumbs={[{ name: 'Home', href: '/' }, { name: 'Book a demo', href: '/demo' }]}>
      <h1 className="text-[34px] md:text-[48px] font-light text-[#111] leading-[1.1] tracking-[-0.02em] mb-5">Book a demo</h1>
      <p className="text-[16px] md:text-[17px] text-slate-600 font-light leading-relaxed mb-8">
        In a short call we set Cogpite up around your firm and walk through tenders that are open right now in your market.
      </p>
      <ul className="space-y-2.5 text-[15px] text-slate-700 mb-10 list-disc pl-5">
        <li>The live tenders that match your services and technology stack</li>
        <li>How the AI summary saves you reading every bid document</li>
        <li>Setting alert rules so your team hears about new tenders first</li>
        <li>Which plan fits: Local Scout ($99 a month) or Enterprise Hunter ($499 a month)</li>
      </ul>
      <div className="rounded-2xl ring-1 ring-slate-200 p-6 md:p-8">
        <RequestForm subject="Demo request" button="Request a demo" />
      </div>

      <section className="mt-12 border-t border-slate-200 pt-10 space-y-6 text-[15px] text-slate-600 leading-relaxed">
        <h2 className="text-[20px] font-semibold text-[#111] tracking-tight">What happens during your 20-minute walkthrough</h2>
        <p>
          Before the call, tell us which countries you bid in (Uganda, Kenya, Rwanda, or Tanzania) and the ICT services you deliver
          such as software development, networking, cybersecurity, cloud, ERP, or hardware supply. We prepare a live workspace
          filtered to open public and donor tenders that actually match your capabilities.
        </p>
        <p>
          During the session we demonstrate how Cogpite monitors eGP Uganda, e-GP Kenya, Umucyo Rwanda, NeST Tanzania, and donor
          portals automatically, uses AI to extract scope, tech stack, budget tier, and deadlines from long bidding documents, and
          routes high-confidence matches to your team via email, webhooks, or API. Prefer to explore immediately?{' '}
          <Link href="/signup?source=demo_page" className="text-[#477a56] font-medium hover:underline">
            Create your account
          </Link>{' '}
          or review our{' '}
          <Link href="/pricing" className="text-[#477a56] font-medium hover:underline">
            pricing plans
          </Link>
          .
        </p>
      </section>
    </Page>
  )
}
