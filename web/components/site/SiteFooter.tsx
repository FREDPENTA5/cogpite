import Link from 'next/link'
import { SITE } from '@/lib/site'

const COLUMNS = [
  {
    title: 'Product',
    links: [
      { href: '/ai-rfp-software', label: 'AI RFP Software' },
      { href: '/ai-tender-intelligence', label: 'AI Tender Intelligence' },
      { href: '/tools/tender-readiness-checker', label: 'Tender Readiness Checker' },
      { href: '/features', label: 'Features' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/demo', label: 'Book a demo' },
      { href: '/signup', label: 'Create an account' },
      { href: '/login', label: 'Sign in' },
    ],
  },
  {
    title: 'Tenders',
    links: [
      { href: '/uganda-tenders', label: 'Uganda tenders' },
      { href: '/kenya-tenders', label: 'Kenya tenders' },
      { href: '/rwanda-tenders', label: 'Rwanda tenders' },
      { href: '/tanzania-tenders', label: 'Tanzania tenders' },
      { href: '/uganda-tenders/ict', label: 'Open ICT tenders in Uganda' },
    ],
  },
  {
    title: 'Guides',
    links: [
      { href: '/blog/best-tender-alert-platforms-east-africa', label: 'Best tender platforms (2026)' },
      { href: '/blog/ai-tender-intelligence-software-guide', label: 'AI tools for tenders & RFPs' },
      { href: '/blog/egp-2-0-supplier-registration-uganda', label: 'eGP supplier registration' },
      { href: '/blog/how-to-use-egp-kenya', label: 'e-GP Kenya guide' },
      { href: '/blog', label: 'All guides' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/about', label: 'About' },
      { href: '/contact', label: 'Contact' },
      { href: '/privacy', label: 'Privacy policy' },
      { href: '/terms', label: 'Terms of service' },
    ],
  },
]

export default function SiteFooter() {
  return (
    <footer className="bg-white border-t border-slate-100 pt-14 md:pt-20 pb-10">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 md:gap-10 mb-12">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2 mb-5" aria-label="Cogpite home">
              <img src="/cogpite-icon.png" alt="" width={24} height={24} className="h-6 w-6" />
              <span className="text-lg font-medium text-slate-900 tracking-tight">Cogpite</span>
            </Link>
            <p className="text-sm text-slate-500 leading-relaxed">
              Procurement intelligence for ICT firms in East Africa. Based in {SITE.city}, {SITE.country}.
            </p>
            <a href={`mailto:${SITE.email}`} className="block mt-4 text-sm text-slate-700 hover:text-black">
              {SITE.email}
            </a>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h2 className="text-slate-900 font-semibold mb-5 text-sm">{col.title}</h2>
              <ul className="space-y-3 text-sm text-slate-500">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="hover:text-slate-900 transition-colors">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="pt-8 border-t border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <p>© {new Date().getFullYear()} Cogpite. All rights reserved.</p>
          <div className="flex gap-6">
            <a href={SITE.twitter} rel="me noopener" target="_blank" className="hover:text-slate-900">X (Twitter)</a>
            <a href={SITE.linkedin} rel="me noopener" target="_blank" className="hover:text-slate-900">LinkedIn</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
