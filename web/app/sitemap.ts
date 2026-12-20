import { MetadataRoute } from 'next'
import { getAllPosts } from '@/lib/blog'
import { LANDINGS, isIndexable, feedUpdatedAt } from '@/lib/uganda'
import { awardsIndexable, awardsUpdatedAt } from '@/lib/awards'
import { COUNTRIES, COUNTRY_SLUGS } from '@/lib/countries'
import { countryFeedUpdatedAt } from '@/lib/east-africa'

// Rebuilt hourly: landing pages join the sitemap once they have enough live tenders.
export const revalidate = 3600

// Every URL here must return 200 and be indexable. Pages are added from
// their registries (blog files, landing pages, countries), so a new post
// or country page appears here automatically.
//
// lastmod is only useful to Google when it is true, so it comes from a real
// date: a post's `updated` field, a tender feed's timestamp or a country
// guide's `checked` date. Pages with no real change date (home, pricing,
// legal) get none. Never use the current time: that claims every page
// changed on every rebuild, and Google learns to ignore the field.
const toDate = (value?: string | null): Date | undefined => {
  if (!value) return undefined
  const d = new Date(value.length === 10 ? `${value}T00:00:00Z` : value)
  return Number.isNaN(d.getTime()) ? undefined : d
}

const latest = (...dates: (Date | undefined)[]): Date | undefined =>
  dates.filter((d): d is Date => !!d).sort((a, b) => b.getTime() - a.getTime())[0]

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://cogpite.com'
  const page = (path: string, changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly', priority: number, lastModified?: Date) => ({
    url: `${base}${path}`,
    changeFrequency,
    priority,
    ...(lastModified ? { lastModified } : {}),
  })

  const posts = getAllPosts()
  const ugandaFeed = toDate(feedUpdatedAt)

  return [
    page('/', 'weekly', 1),
    page('/ai-rfp-software', 'weekly', 0.95),
    page('/ai-tender-intelligence', 'weekly', 0.95),
    page('/tools/tender-readiness-checker', 'monthly', 0.9),
    page('/features', 'monthly', 0.9),
    page('/pricing', 'monthly', 0.9),
    page('/uganda-tenders', 'daily', 0.9, ugandaFeed),
    ...COUNTRY_SLUGS.map((c) =>
      page(`/${c}-tenders`, 'weekly', 0.8, latest(toDate(countryFeedUpdatedAt(c)), toDate(COUNTRIES.find((x) => x.slug === c)?.checked))),
    ),
    ...LANDINGS.filter((l) => isIndexable(l.slug)).map((l) => page(`/uganda-tenders/${l.slug}`, 'daily', 0.8, ugandaFeed)),
    ...(awardsIndexable() ? [page('/uganda-tenders/awarded', 'daily', 0.7, toDate(awardsUpdatedAt))] : []),
    page('/blog', 'weekly', 0.8, latest(...posts.map((p) => toDate(p.updated)))),
    ...posts.map((p) => page(`/blog/${p.slug}`, 'monthly', p.slug === 'ict-tenders-in-uganda' ? 0.9 : 0.7, toDate(p.updated))),
    page('/about', 'monthly', 0.6),
    page('/demo', 'monthly', 0.6),
    page('/contact', 'yearly', 0.5),
    page('/privacy', 'yearly', 0.3),
    page('/terms', 'yearly', 0.3),
  ]
}
