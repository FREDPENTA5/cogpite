import { MetadataRoute } from 'next'
import { getAllPosts } from '@/lib/blog'
import { LANDINGS, isIndexable } from '@/lib/uganda'
import { awardsIndexable, awardsUpdatedAt } from '@/lib/awards'
import { COUNTRY_SLUGS } from '@/lib/countries'

// Rebuilt hourly: landing pages join the sitemap once they have enough live tenders.
export const revalidate = 3600

// Every URL here must return 200 and be indexable. Pages are added from
// their registries (blog files, landing pages, countries), so a new post
// or country page appears here automatically.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://cogpite.com'
  const now = new Date()
  const page = (path: string, changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly', priority: number, lastModified: Date = now) => ({
    url: `${base}${path}`,
    lastModified,
    changeFrequency,
    priority,
  })

  return [
    page('/', 'weekly', 1),
    page('/features', 'monthly', 0.9),
    page('/pricing', 'monthly', 0.9),
    page('/uganda-tenders', 'daily', 0.9),
    ...COUNTRY_SLUGS.map((c) => page(`/${c}-tenders`, 'weekly', 0.8)),
    ...LANDINGS.filter((l) => isIndexable(l.slug)).map((l) => page(`/uganda-tenders/${l.slug}`, 'daily', 0.8)),
    ...(awardsIndexable() ? [page('/uganda-tenders/awarded', 'daily', 0.7, awardsUpdatedAt ? new Date(awardsUpdatedAt) : now)] : []),
    page('/blog', 'weekly', 0.8),
    ...getAllPosts().map((p) => page(`/blog/${p.slug}`, 'monthly', p.slug === 'ict-tenders-in-uganda' ? 0.9 : 0.7, new Date(`${p.updated}T00:00:00Z`))),
    page('/about', 'monthly', 0.6),
    page('/demo', 'monthly', 0.6),
    page('/contact', 'yearly', 0.5),
    page('/privacy', 'yearly', 0.3),
    page('/terms', 'yearly', 0.3),
  ]
}
