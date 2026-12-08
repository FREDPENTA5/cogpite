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

export type Tally = { name: string; count: number; ugx: number }

export const CATEGORY_LABELS: Record<string, string> = {
  hardware: 'Hardware & equipment',
  networking: 'Networking & infra',
  'software-development': 'Software & systems',
  cybersecurity: 'Cybersecurity',
  kampala: 'Kampala / KCCA',
  'e-government': 'E-government',
  'ict-consultancy': 'ICT consultancy',
}

export const normAwardName = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()

function tally(awards: Award[], names: (a: Award) => string[]): Tally[] {
  const map = new Map<string, Tally>()
  for (const a of awards) {
    for (const name of names(a)) {
      const key = normAwardName(name)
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
  const top = (rows: Tally[]) => [...rows].sort((x, y) => y.ugx - x.ugx || y.count - x.count).slice(0, 8)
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

export function categoryBreakdown(awards: Award[]) {
  return Object.entries(CATEGORY_LABELS)
    .map(([slug, label]) => {
      const matching = awards.filter((a) => a.tags.includes(slug))
      const ugx = matching.reduce((sum, a) => sum + (a.currency === 'UGX' ? a.amount : 0), 0)
      return { slug, label, count: matching.length, ugx }
    })
    .filter((row) => row.count > 0)
    .sort((a, b) => b.ugx - a.ugx || b.count - a.count)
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
