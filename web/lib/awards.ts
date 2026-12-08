import data from '@/data/uganda-awards.json'

// Recently awarded ICT contracts in Uganda, built daily by the "Uganda
// tenders" GitHub Action from PPDA's open contracting data (ODC-By). Each
// record is one award: who won, from which buyer, for how much.

export type Award = {
  id: string
  title: string
  buyer: string
  suppliers: string[]
  amount: number
  currency: string
  date: string
  method?: string
  tags: string[]
}

type Feed = { updatedAt: string | null; source: string; awards: Award[] }
const feed = data as Feed

export const awardsUpdatedAt = feed.updatedAt
export const awardsSource = feed.source

// Like the tender landing pages, the awards page goes into search results
// only once there is enough real data on it.
export const MIN_AWARDS = 10

export const allAwards = (): Award[] => [...feed.awards].sort((a, b) => b.date.localeCompare(a.date) || b.amount - a.amount)
export const awardsIndexable = () => feed.awards.length >= MIN_AWARDS

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()

type Tally = { name: string; count: number; ugx: number }

function tally(awards: Award[], names: (a: Award) => string[]): Tally[] {
  const map = new Map<string, Tally>()
  for (const a of awards) {
    for (const name of names(a)) {
      const key = norm(name)
      const row = map.get(key) ?? { name, count: 0, ugx: 0 }
      row.count += 1
      if (a.currency === 'UGX') row.ugx += a.amount / names(a).length
      map.set(key, row)
    }
  }
  return [...map.values()]
}

// Totals are in UGX only, since awards in other currencies cannot be added to them.
export function awardStats(awards: Award[]) {
  const ugx = awards.filter((a) => a.currency === 'UGX')
  const dates = awards.map((a) => a.date).sort()
  const suppliers = tally(awards, (a) => a.suppliers)
  const buyers = tally(awards, (a) => [a.buyer])
  const top = (rows: Tally[]) => [...rows].sort((x, y) => y.ugx - x.ugx || y.count - x.count).slice(0, 6)
  return {
    count: awards.length,
    ugxCount: ugx.length,
    totalUgx: ugx.reduce((sum, a) => sum + a.amount, 0),
    supplierCount: suppliers.length,
    buyerCount: buyers.length,
    from: dates[0] ?? null,
    to: dates[dates.length - 1] ?? null,
    topSuppliers: top(suppliers),
    topBuyers: top(buyers),
  }
}

export function formatMoney(amount: number, currency = 'UGX') {
  return `${currency} ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(amount)}`
}

// 3,400,000,000 -> "UGX 3.4 billion", for headline figures.
export function formatMoneyShort(amount: number, currency = 'UGX') {
  const n = (v: number, unit: string) => `${currency} ${v >= 100 ? v.toFixed(0) : v.toFixed(1).replace(/\.0$/, '')} ${unit}`
  if (amount >= 1e9) return n(amount / 1e9, 'billion')
  if (amount >= 1e6) return n(amount / 1e6, 'million')
  return formatMoney(amount, currency)
}
