import Link from 'next/link'
import SiteHeader from './SiteHeader'
import SiteFooter from './SiteFooter'
import { abs } from '@/lib/site'

export function JsonLd({ data }: { data: object | object[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
}

export type Crumb = { name: string; href: string }

export function breadcrumbLd(crumbs: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: abs(c.href) })),
  }
}

export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-[13px] text-slate-500 mb-6">
      <ol className="flex flex-wrap items-center gap-1.5">
        {crumbs.map((c, i) => (
          <li key={c.href} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden="true">/</span>}
            {i < crumbs.length - 1 ? (
              <Link href={c.href} className="hover:text-slate-900">{c.name}</Link>
            ) : (
              <span className="text-slate-700">{c.name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

// Standard marketing page: shared header and footer, breadcrumbs with
// matching BreadcrumbList data, and a consistent content width.
export default function Page({
  crumbs,
  children,
  wide = false,
}: {
  crumbs?: Crumb[]
  children: React.ReactNode
  wide?: boolean
}) {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader />
      {crumbs && <JsonLd data={breadcrumbLd(crumbs)} />}
      <main className="pt-[104px] md:pt-[120px] pb-20 md:pb-28">
        <div className={`${wide ? 'max-w-[1100px]' : 'max-w-3xl'} mx-auto px-4 sm:px-6`}>
          {crumbs && <Breadcrumbs crumbs={crumbs} />}
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}

export function CtaBox({
  title,
  text,
  primaryHref = '/signup',
  primaryLabel = 'Create your free account',
  secondaryHref = '/demo',
  secondaryLabel = 'Book a demo',
}: {
  title?: string
  text?: string
  primaryHref?: string
  primaryLabel?: string
  secondaryHref?: string
  secondaryLabel?: string
}) {
  return (
    <aside className="mt-14 rounded-2xl bg-[#f3f7f4] p-6 md:p-8">
      <h2 className="text-[20px] md:text-[22px] font-semibold text-[#111] tracking-tight mb-2">
        {title ?? 'Stop checking portals by hand'}
      </h2>
      <p className="text-[15px] text-slate-600 leading-relaxed mb-5">
        {text ??
          'Cogpite watches East African procurement portals, reads the tender documents and alerts you to the ICT tenders that match your firm.'}
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href={primaryHref} className="bg-[#111] text-white text-[14px] px-5 py-2.5 rounded-[10px] hover:bg-black">
          {primaryLabel}
        </Link>
        <Link href={secondaryHref} className="bg-white text-[#111] text-[14px] px-5 py-2.5 rounded-[10px] border border-[#d4d4d4] hover:border-[#999]">
          {secondaryLabel}
        </Link>
      </div>
    </aside>
  )
}
