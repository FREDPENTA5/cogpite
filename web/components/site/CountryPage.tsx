import type { Metadata } from 'next'
import Link from 'next/link'
import Page, { JsonLd, CtaBox } from '@/components/site/Page'
import FavoriteLink from '@/components/site/FavoriteLink'
import TenderList from '@/components/site/TenderList'
import DigestBox from '@/components/site/DigestBox'
import { getCountry } from '@/lib/countries'
import { countryOpenTenders, countryFeedUpdatedAt, countrySourcesLabel } from '@/lib/east-africa'
import { formatDate, getPost } from '@/lib/blog'
import { DEFAULT_OG_IMAGES, SITE } from '@/lib/site'

export function countryMetadata(slug: string): Metadata {
  const c = getCountry(slug)
  const url = `/${c.slug}-tenders`
  return {
    title: c.title,
    description: c.description,
    alternates: { canonical: url },
    openGraph: { url, title: c.title, description: c.description, images: DEFAULT_OG_IMAGES },
  }
}

export default function CountryPage({ slug }: { slug: string }) {
  const c = getCountry(slug)
  const path = `/${c.slug}-tenders`
  const guides = c.guides.map(getPost).filter(Boolean)
  const openTenders = countryOpenTenders(c.slug)
  const updatedAt = countryFeedUpdatedAt(c.slug)
  const shownTenders = openTenders.slice(0, 20)
  return (
    <Page crumbs={[{ name: 'Home', href: '/' }, { name: `${c.name} tenders`, href: path }]}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: c.title,
          description: c.description,
          url: `${SITE.url}${path}`,
          dateModified: c.checked,
          author: { '@type': 'Person', name: 'Fred Mutabazi', worksFor: { '@id': `${SITE.url}/#organization` } },
          publisher: { '@id': `${SITE.url}/#organization` },
          about: { '@type': 'Country', name: c.name },
        }}
      />
      {shownTenders.length > 0 && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: `Open ICT tenders in ${c.name}`,
            url: `${SITE.url}${path}#open-tenders`,
            numberOfItems: openTenders.length,
            itemListElement: shownTenders.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.title, url: t.url })),
          }}
        />
      )}
      <article>
        <h1 className="text-[30px] md:text-[44px] font-normal text-[#111] leading-[1.15] tracking-[-0.02em] mb-5">{c.title}</h1>
        <p className="text-[14px] text-slate-500 mb-8">
          Last checked <time dateTime={c.checked}>{formatDate(c.checked)}</time>. Summarises public sources; the tender document governs each bid.
        </p>
        <p className="text-[17px] text-slate-700 leading-relaxed mb-6">{c.intro}</p>

        <aside className="mb-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-[#d7e5db] bg-[#f3f7f4] p-4 sm:p-5">
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-[#111]">
              {openTenders.length > 0
                ? `${openTenders.length} open ${c.name} ICT ${openTenders.length === 1 ? 'tender' : 'tenders'} tracked right now`
                : `Get free weekly ${c.name} ICT tender alerts`}
            </p>
            <p className="text-[13px] text-slate-600 mt-0.5">
              Skip manual portal checks — Cogpite extracts scope, tech stack, and deadlines for matching {c.name} RFPs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {openTenders.length > 0 ? (
              <a
                href="#open-tenders"
                className="bg-[#111] text-white text-[13px] font-medium px-4 py-2.5 rounded-[9px] hover:bg-black transition-colors whitespace-nowrap text-center"
              >
                Jump to open tenders
              </a>
            ) : (
              <a
                href="#tender-digest"
                className="bg-[#111] text-white text-[13px] font-medium px-4 py-2.5 rounded-[9px] hover:bg-black transition-colors whitespace-nowrap text-center"
              >
                Get free alerts
              </a>
            )}
            {openTenders.length > 0 && (
              <a
                href="#tender-digest"
                className="text-[13px] font-medium text-[#477a56] hover:underline whitespace-nowrap"
              >
                Get weekly alerts
              </a>
            )}
          </div>
        </aside>

        <div className="table-wrap mb-12">
          <table className="compare">
            <caption className="sr-only">Key facts about public procurement in {c.name}</caption>
            <tbody>
              {c.facts.map(([k, v]) => (
                <tr key={k}>
                  <th scope="row">{k}</th>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {openTenders.length > 0 && (
          <section id="open-tenders" className="mb-12">
            <h2 className="text-[22px] md:text-[26px] font-normal tracking-tight mb-2">Open ICT tenders in {c.name}</h2>
            <p className="text-[13px] text-slate-500 mb-5">
              {openTenders.length} open {openTenders.length === 1 ? 'tender' : 'tenders'}
              {updatedAt && (
                <>
                  {' '}· updated{' '}
                  <time dateTime={updatedAt}>
                    {new Date(updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Kampala' })}
                  </time>
                </>
              )}{' '}
              · Sources: {countrySourcesLabel(c.slug, openTenders)}
            </p>
            <TenderList tenders={shownTenders} country={c.name} emptyText="" />
            {openTenders.length > shownTenders.length && (
              <p className="mt-3 text-[13px] text-slate-500">
                Showing the {shownTenders.length} earliest-closing notices of {openTenders.length} open ICT tenders.
              </p>
            )}
          </section>
        )}

        <div className="article">
          {c.sections.map((s) => (
            <section key={s.heading}>
              <h2>{s.heading}</h2>
              {s.paragraphs.map((p) => (
                <p key={p.slice(0, 40)}>{p}</p>
              ))}
              {s.bullets && (
                <ul>
                  {s.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          <h2>Sources</h2>
          <ul>
            {c.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener">{s.label}</a>
              </li>
            ))}
          </ul>
        </div>
      </article>

      {guides.length > 0 && (
        <section className="mt-12">
          <h2 className="text-[20px] font-semibold tracking-tight mb-4">In-depth {c.name} tender guides</h2>
          <ul className="space-y-3 text-[15px]">
            {guides.map((g) => (
              <li key={g!.slug}>
                <Link href={`/blog/${g!.slug}`} className="text-[#477a56] hover:underline font-medium">
                  {g!.title}
                </Link>
                <p className="text-[13px] text-slate-600 mt-0.5">{g!.description}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <DigestBox market={c.name} />

      <CtaBox
        title={`Stop checking ${c.name} tender portals by hand`}
        text={`Cogpite tracks ${c.name} and East African government, NGO and donor procurement portals daily and alerts your team to matching ICT bids.`}
        primaryHref={`/signup?market=${encodeURIComponent(c.name)}&source=country_bottom`}
        primaryLabel="Start free account"
        secondaryHref="/demo"
        secondaryLabel="Book a demo"
      />

      <FavoriteLink className="mt-6" />

      <p className="mt-10 text-[15px] text-slate-600">
        Bidding in Uganda too? See <Link href="/uganda-tenders" className="underline">Uganda tenders and guides</Link>
        {c.slug !== 'kenya' && <>, <Link href="/kenya-tenders" className="underline">Kenya</Link></>}
        {c.slug !== 'rwanda' && <>, <Link href="/rwanda-tenders" className="underline">Rwanda</Link></>}
        {c.slug !== 'tanzania' && <>, <Link href="/tanzania-tenders" className="underline">Tanzania</Link></>}.
      </p>
    </Page>
  )
}
