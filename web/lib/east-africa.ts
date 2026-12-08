import data from '@/data/east-africa-tenders.json'
import { SOURCE_LABELS, type Tender, type TenderSource } from '@/lib/uganda'

type CountrySlug = 'kenya' | 'rwanda' | 'tanzania'

type CountryFeed = {
  updatedAt: string | null
  source: string
  tenders: Tender[]
}

const feed = data as { updatedAt: string | null; countries: Partial<Record<CountrySlug, CountryFeed>> }

export function countryOpenTenders(slug: CountrySlug): Tender[] {
  const now = Date.now()
  const list = feed.countries?.[slug]?.tenders ?? []
  return list
    .filter((t) => new Date(t.deadline).getTime() > now)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
}

export function countryFeedUpdatedAt(slug: CountrySlug): string | null {
  return feed.countries?.[slug]?.updatedAt ?? feed.updatedAt ?? null
}

export function countrySourcesLabel(slug: CountrySlug, tenders: Tender[]): string {
  const used = (Object.keys(SOURCE_LABELS) as TenderSource[]).filter((s) => tenders.some((t) => t.source === s))
  if (used.length === 0) return feed.countries?.[slug]?.source ?? 'Official procurement portals'
  const names = used.map((s) => SOURCE_LABELS[s])
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]
}
