import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Page, { JsonLd, CtaBox } from '@/components/site/Page'
import DigestBox from '@/components/site/DigestBox'
import TenderList from '@/components/site/TenderList'
import { LANDINGS, getLanding, openTenders, isIndexable, feedUpdatedAt, sourcesLabel, PILLAR_SLUG } from '@/lib/uganda'
import { getPost } from '@/lib/blog'
import { DEFAULT_OG_IMAGES, SITE } from '@/lib/site'

export const dynamicParams = false
// Re-check hourly so tenders that close drop off the page, and the page
// flips between noindex and indexable as the live count changes.
export const revalidate = 3600

export function generateStaticParams() {
  return LANDINGS.map((l) => ({ topic: l.slug }))
}

export function generateMetadata({ params }: { params: { topic: string } }): Metadata {
  const l = getLanding(params.topic)
  if (!l) return {}
  const url = `/uganda-tenders/${l.slug}`
  return {
    title: l.title,
    description: l.description,
    alternates: { canonical: url },
    openGraph: { url, title: l.title, description: l.description, images: DEFAULT_OG_IMAGES },
    robots: isIndexable(l.slug) ? undefined : { index: false, follow: true },
  }
}

export default function LandingPage({ params }: { params: { topic: string } }) {
  const l = getLanding(params.topic)
  if (!l) notFound()
  const tenders = openTenders(l.slug)
  const pillar = getPost(PILLAR_SLUG)
  const guides = l.guides.map(getPost).filter(Boolean)
  const url = `${SITE.url}/uganda-tenders/${l.slug}`

  return (
    <Page
      crumbs={[
        { name: 'Home', href: '/' },
        { name: 'Uganda tenders', href: '/uganda-tenders' },
        { name: l.title, href: `/uganda-tenders/${l.slug}` },
      ]}
    >
      {tenders.length > 0 && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: l.title,
            url,
            numberOfItems: tenders.length,
            itemListElement: tenders.slice(0, 50).map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.title, url: t.url })),
          }}
        />
      )}
      <h1 className="text-[32px] md:text-[46px] font-light text-[#111] leading-[1.1] tracking-[-0.02em] mb-5">{l.title}</h1>
      <p className="text-[16px] md:text-[17px] text-slate-600 font-light leading-relaxed mb-3">{l.intro}</p>
      <p className="text-[13px] text-slate-500 mb-10">
        {tenders.length} open {tenders.length === 1 ? 'tender' : 'tenders'}
        {feedUpdatedAt && (
          <>
            {' '}· updated{' '}
            <time dateTime={feedUpdatedAt}>
              {new Date(feedUpdatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Kampala' })}
            </time>
          </>
        )}{' '}
        · Sources: {sourcesLabel(tenders)}
      </p>

      <TenderList
        tenders={tenders}
        emptyText="No open tenders in this category right now. New notices are published every week; Cogpite users get an alert the day a matching tender appears."
      />

      <DigestBox market="Uganda" />

      <CtaBox
        title="Get these tenders before your competitors"
        text="Cogpite reads each bidding document, pulls out the budget, scope and requirements, and alerts your team when a tender matches your firm."
      />

      <section className="mt-14">
        <h2 className="text-[20px] font-semibold tracking-tight mb-4">Guides for this kind of tender</h2>
        <ul className="space-y-3 text-[15px]">
          {pillar && (
            <li>
              <Link href={`/blog/${pillar.slug}`} className="text-[#477a56] hover:underline">{pillar.title}</Link>
            </li>
          )}
          {guides.map((g) => (
            <li key={g!.slug}>
              <Link href={`/blog/${g!.slug}`} className="text-[#477a56] hover:underline">{g!.title}</Link>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[14px] space-x-5">
          <Link href="/uganda-tenders/awarded" className="text-[#477a56] hover:underline">Who won recent ICT contracts</Link>
          <Link href="/uganda-tenders" className="text-slate-600 hover:underline">All Uganda tender categories and guides</Link>
        </p>
      </section>
    </Page>
  )
}
