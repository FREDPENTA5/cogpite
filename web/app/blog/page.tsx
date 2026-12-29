import type { Metadata } from 'next'
import Page, { JsonLd } from '@/components/site/Page'
import FavoriteLink from '@/components/site/FavoriteLink'
import BlogHub, { type BlogCardPost, type BlogCategory } from '@/components/blog/BlogHub'
import { getAllPosts, formatDate } from '@/lib/blog'
import { DEFAULT_OG_IMAGES, SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Tender Guides & Playbooks for East African ICT Firms',
  description:
    'Structured, source-checked guides to finding, qualifying, and winning government and donor ICT tenders across Uganda, Kenya, Rwanda, and Tanzania.',
  alternates: { canonical: '/blog', types: { 'application/rss+xml': `${SITE.url}/blog/rss.xml` } },
  openGraph: { url: '/blog', title: 'Cogpite tender guides & playbooks', images: DEFAULT_OG_IMAGES },
}

function classifyPost(slug: string, title: string): BlogCategory {
  const s = `${slug} ${title}`.toLowerCase()
  if (s.includes('ai-tender') || s.includes('platform') || s.includes('qualify-a-government')) {
    return 'AI & RFP Intelligence'
  }
  if (s.includes('awards-data') || s.includes('world-bank')) {
    return 'Market & Awards Data'
  }
  if (s.includes('kenya') || s.includes('rwanda') || s.includes('tanzania') || s.includes('umucyo') || s.includes('nest')) {
    return 'Kenya, Rwanda & Tanzania'
  }
  if (s.includes('bid-security') || s.includes('evaluation') || s.includes('rejected') || s.includes('local-content') || s.includes('nita-u') || s.includes('how-to-bid')) {
    return 'Bid Strategy & Compliance'
  }
  return 'Uganda eGP & PPDA'
}

export default function BlogIndex() {
  const posts = getAllPosts()
  const cards: BlogCardPost[] = posts.map((p) => ({
    slug: p.slug,
    title: p.title,
    description: p.description,
    updated: p.updated,
    updatedFormatted: formatDate(p.updated),
    minutes: p.minutes,
    category: classifyPost(p.slug, p.title),
  }))

  return (
    <Page wide crumbs={[{ name: 'Home', href: '/' }, { name: 'Guides', href: '/blog' }]}>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Blog',
          '@id': `${SITE.url}/blog#blog`,
          name: 'Cogpite tender guides',
          url: `${SITE.url}/blog`,
          publisher: { '@id': `${SITE.url}/#organization` },
          blogPost: posts.map((p) => ({
            '@type': 'BlogPosting',
            headline: p.title,
            url: `${SITE.url}/blog/${p.slug}`,
            datePublished: p.published,
          })),
        }}
      />

      <BlogHub posts={cards} />

      <FavoriteLink className="mt-14" />
    </Page>
  )
}
