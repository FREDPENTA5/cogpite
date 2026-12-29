import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Page, { JsonLd, CtaBox } from '@/components/site/Page'
import FavoriteLink from '@/components/site/FavoriteLink'
import DigestBox from '@/components/site/DigestBox'
import { getAllPosts, getPost, formatDate } from '@/lib/blog'
import { DEFAULT_OG_IMAGES, SITE } from '@/lib/site'

export const dynamicParams = false

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }))
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const post = getPost(params.slug)
  if (!post) return {}
  const url = `/blog/${post.slug}`
  return {
    title: post.title,
    description: post.description,
    authors: [{ name: post.author }],
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      url,
      title: post.title,
      description: post.description,
      publishedTime: post.published,
      modifiedTime: post.updated,
      authors: [post.author],
      images: DEFAULT_OG_IMAGES,
    },
    twitter: { card: 'summary_large_image', title: post.title, description: post.description, images: ['/og-image.png'] },
  }
}

const PILLAR = 'ict-tenders-in-uganda'

function postMarket(slug: string) {
  if (slug.includes('kenya')) return { name: 'Kenya', href: '/kenya-tenders', label: 'All Kenya tender rules and open ICT tenders' }
  if (slug.includes('rwanda')) return { name: 'Rwanda', href: '/rwanda-tenders', label: 'All Rwanda tender rules and open ICT tenders' }
  if (slug.includes('tanzania')) return { name: 'Tanzania', href: '/tanzania-tenders', label: 'All Tanzania tender rules and open ICT tenders' }
  return { name: 'Uganda', href: '/uganda-tenders', label: 'All Uganda tender guides and open tenders' }
}

export default function PostPage({ params }: { params: { slug: string } }) {
  const post = getPost(params.slug)
  if (!post) notFound()
  const all = getAllPosts()
  const market = postMarket(post.slug)
  const pillar = market.name === 'Uganda' ? all.find((p) => p.slug === PILLAR) : undefined
  const related = all.filter((p) => p.slug !== post.slug && p.slug !== PILLAR).slice(0, 4)
  const url = `${SITE.url}/blog/${post.slug}`

  return (
    <Page
      crumbs={[
        { name: 'Home', href: '/' },
        { name: 'Guides', href: '/blog' },
        { name: post.title, href: `/blog/${post.slug}` },
      ]}
    >
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          '@id': `${url}#article`,
          headline: post.title,
          description: post.description,
          url,
          mainEntityOfPage: url,
          datePublished: post.published,
          dateModified: post.updated,
          inLanguage: 'en',
          keywords: post.keyword,
          image: `${SITE.url}${SITE.ogImage}`,
          author: { '@type': 'Person', name: post.author, jobTitle: 'Founder and CEO', worksFor: { '@id': `${SITE.url}/#organization` } },
          publisher: { '@id': `${SITE.url}/#organization` },
          isPartOf: { '@id': `${SITE.url}/#website` },
          about: { '@type': 'Thing', name: `Public procurement in ${market.name}` },
        }}
      />
      {post.faqs.length > 0 && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: post.faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
          }}
        />
      )}

      <article>
        <header className="mb-7">
          <h1 className="text-[30px] md:text-[44px] font-normal text-[#111] leading-[1.15] tracking-[-0.02em] mb-5">{post.title}</h1>
          <p className="text-[14px] text-slate-500">
            By {post.author} · Updated <time dateTime={post.updated}>{formatDate(post.updated)}</time> · {post.minutes} min read
          </p>
        </header>

        <aside className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-[#d7e5db] bg-[#f3f7f4] p-4 sm:p-5">
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-[#111]">
              {post.slug === 'uganda-ict-contract-awards-data'
                ? 'Explore the live Uganda PPDA ICT awards database'
                : `Looking for open ${market.name} tenders right now?`}
            </p>
            <p className="text-[13px] text-slate-600 mt-0.5">
              {post.slug === 'uganda-ict-contract-awards-data'
                ? 'Filter 400+ recent awards by buyer, supplier and contract value, updated daily.'
                : `Browse live ${market.name} ICT notices or get matching deadlines sent to your inbox free.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href={post.slug === 'uganda-ict-contract-awards-data' ? '/uganda-tenders/awarded' : market.href}
              className="bg-[#111] text-white text-[13px] font-medium px-4 py-2 rounded-[9px] hover:bg-black transition-colors whitespace-nowrap"
            >
              {post.slug === 'uganda-ict-contract-awards-data'
                ? 'Open live awards database'
                : `Browse ${market.name} tenders`}
            </Link>
            <a
              href="#tender-digest"
              className="text-[13px] font-medium text-[#477a56] hover:underline whitespace-nowrap"
            >
              Get free alerts
            </a>
          </div>
        </aside>

        {post.headings.length > 3 && (
          <nav aria-label="On this page" className="mb-10 rounded-xl bg-[#f6f6f6] p-5">
            <h2 className="text-[13px] font-semibold text-slate-500 mb-3">On this page</h2>
            <ol className="space-y-1.5 text-[14px] list-decimal pl-5">
              {post.headings.map((h) => (
                <li key={h.id}>
                  <a href={`#${h.id}`} className="text-slate-700 hover:text-black hover:underline">{h.text}</a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <div className="article" dangerouslySetInnerHTML={{ __html: post.html }} />
      </article>

      <DigestBox market={market.name} />

      <CtaBox
        title={`Stop checking ${market.name} portals by hand`}
        text={`Cogpite watches ${market.name} and East African procurement portals daily, reads the tender documents and alerts your team to matching ICT bids.`}
        primaryHref={`/signup?market=${encodeURIComponent(market.name)}&source=blog_bottom`}
        primaryLabel="Start free account"
        secondaryHref={market.href}
        secondaryLabel={`Browse ${market.name} tenders`}
      />

      <FavoriteLink className="mt-6" />

      {(pillar || related.length > 0) && (
        <section className="mt-14">
          <h2 className="text-[20px] font-semibold tracking-tight mb-5">Keep reading</h2>
          <ul className="grid sm:grid-cols-2 gap-4">
            {[...(pillar && pillar.slug !== post.slug ? [pillar] : []), ...related].slice(0, 4).map((p) => (
              <li key={p.slug}>
                <Link href={`/blog/${p.slug}`} className="block h-full rounded-xl ring-1 ring-slate-200 p-5 hover:ring-slate-400 transition">
                  <span className="block text-[15px] font-semibold text-slate-900 mb-1.5">{p.title}</span>
                  <span className="block text-[13px] text-slate-500 leading-relaxed">{p.description}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-[14px]">
            <Link href={market.href} className="text-[#477a56] hover:underline">{market.label}</Link>
          </p>
        </section>
      )}
    </Page>
  )
}
