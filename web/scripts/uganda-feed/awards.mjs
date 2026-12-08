// Builds the list of recently awarded ICT contracts from PPDA's open
// contracting data. A procurement appears in several releases (planning,
// tender, award, contract), so they are grouped by process first.
import { tagsFor } from './ict.mjs'
import { iso } from './text.mjs'

const DAY = 86_400_000

const tidy = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
const nameOf = (s) => {
  const n = tidy(s).replace(/^(?:m\/s\.?|messrs\.?)\s+/i, '')
  // Shouty all-caps names read better in sentence case, but keep short acronyms.
  return n.length > 5 && n === n.toUpperCase() ? n.toLowerCase().replace(/(^|[\s(/&-])([a-z])/g, (_, a, b) => a + b.toUpperCase()) : n
}

export function buildAwards(releases, now = Date.now(), { months = 12, max = 400 } = {}) {
  const since = now - months * 31 * DAY
  const byProcess = new Map()
  for (const r of releases) {
    const key = r.ocid ?? r.id
    if (!key) continue
    let p = byProcess.get(key)
    if (!p) byProcess.set(key, (p = { ocid: key, buyer: '', tender: {}, awards: new Map(), contracts: new Map() }))
    if (!p.buyer && r.buyer?.name) p.buyer = tidy(r.buyer.name)
    if (r.tender) p.tender = { ...p.tender, ...Object.fromEntries(Object.entries(r.tender).filter(([, v]) => v != null)) }
    for (const a of r.awards ?? []) p.awards.set(String(a.id), { ...(p.awards.get(String(a.id)) ?? {}), ...a })
    for (const c of r.contracts ?? []) p.contracts.set(String(c.id), c)
  }

  const out = []
  for (const p of byProcess.values()) {
    for (const [id, a] of p.awards) {
      const contract = [...p.contracts.values()].find((c) => String(c.awardID) === id)
      const title = tidy(a.title || contract?.title || p.tender.title)
      const date = iso(a.date)
      const amount = Number(a.value?.amount ?? contract?.value?.amount)
      const suppliers = [...new Set((a.suppliers ?? []).map((s) => nameOf(s.name)).filter(Boolean))]
      if (!title || !date || Date.parse(date) < since || Date.parse(date) > now + DAY) continue
      if (!(amount > 0) || suppliers.length === 0) continue
      const tags = tagsFor({ title, description: a.description ?? contract?.description, buyer: p.buyer })
      if (tags.length === 0) continue
      out.push({
        id: `${p.ocid}/${id}`,
        title,
        buyer: p.buyer || 'Procuring entity not stated',
        suppliers,
        amount,
        currency: a.value?.currency || contract?.value?.currency || 'UGX',
        date,
        method: p.tender.procurementMethod || undefined,
        tags,
      })
    }
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || b.amount - a.amount).slice(0, max)
}
