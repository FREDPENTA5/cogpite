import type { Metadata } from 'next'
import Page from '@/components/site/Page'
import RequestForm from '@/components/site/RequestForm'

export const metadata: Metadata = {
  title: 'Book a Demo',
  description:
    'Book a Cogpite demo and see the open government and donor ICT tenders that match your firm in Uganda, Kenya, Rwanda or Tanzania, before you subscribe.',
  alternates: { canonical: '/demo' },
  openGraph: { url: '/demo', title: 'Book a Cogpite demo' },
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
    </Page>
  )
}
