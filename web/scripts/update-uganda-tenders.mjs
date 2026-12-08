// Refreshes web/data/uganda-tenders.json from PPDA's open contracting data
// (Government Procurement Portal OCDS export, licence ODC-By).
//
//   node web/scripts/update-uganda-tenders.mjs            fetch the current fiscal year from PPDA
//   node web/scripts/update-uganda-tenders.mjs --file x   read OCDS JSON or JSONL from a local file
//
// The feed is only overwritten when PPDA returned data this script could
// read. If the download fails or the data has an unexpected shape the script
// exits with an error and leaves the last good feed in place.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const API = 'https://cdn.ppda.go.ug/api/open-data/v2/ocds/'
const PORTAL = 'https://gpp.ppda.go.ug/'
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'uganda-tenders.json')
const SOURCE = 'PPDA Government Procurement Portal, open contracting data (ODC-By)'
const MAX_TENDERS = 400

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Uganda's fiscal year runs 1 July to 30 June and PPDA names it by its first year.
export function fiscalYears(now = new Date()) {
  const y = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1
  const list = [`${y}-${y + 1}`]
  // Early in a fiscal year, tenders from the last one can still be open.
  if (now.getUTCMonth() >= 6 && now.getUTCMonth() <= 8) list.push(`${y - 1}-${y}`)
  return list
}

export async function exportFiscalYear(fy) {
  const headers = { 'content-type': 'application/json', accept: 'application/json', 'user-agent': 'cogpite-tender-feed/1.0 (+https://cogpite.com)' }
  const res = await fetch(`${API}exports`, { method: 'POST', headers, body: JSON.stringify({ fy, format: 'json' }) })
  if (!res.ok) throw new Error(`Creating export for ${fy} failed: HTTP ${res.status}`)
  let job = await res.json()
  for (let i = 0; i < 40 && !job.download_url; i++) {
    if (!job.status_url) throw new Error(`Export for ${fy} gave no status_url: ${JSON.stringify(job).slice(0, 200)}`)
    if (/fail|error/i.test(job.status ?? '')) throw new Error(`Export for ${fy} failed: ${job.status}`)
    await sleep(30_000)
    const poll = await fetch(job.status_url, { headers })
    if (!poll.ok) throw new Error(`Polling export for ${fy} failed: HTTP ${poll.status}`)
    job = await poll.json()
  }
  if (!job.download_url) throw new Error(`Export for ${fy} did not finish in time`)
  const file = await fetch(job.download_url, { headers })
  if (!file.ok) throw new Error(`Downloading export for ${fy} failed: HTTP ${file.status}`)
  return file.text()
}

// Accepts a release package, an array of packages or releases, or JSON lines.
export function parseReleases(text) {
  const out = []
  const take = (v) => {
    if (Array.isArray(v)) v.forEach(take)
    else if (v && Array.isArray(v.releases)) v.releases.forEach(take)
    else if (v && typeof v === 'object' && (v.ocid || v.tender)) out.push(v)
  }
  try {
    take(JSON.parse(text))
  } catch {
    for (const line of text.split('\n')) {
      const t = line.trim()
      if (!t) continue
      try { take(JSON.parse(t)) } catch { /* skip a broken line */ }
    }
  }
  return out
}

// Keyword rules. Each tag is a landing page slug in web/lib/uganda.ts.
const has = (text, words) => words.some((w) => new RegExp(`(^|[^a-z0-9])${w}($|[^a-z0-9])`, 'i').test(text))
const RULES = {
  ict: ['ict', 'information technology', 'information and communication', 'computers?', 'laptops?', 'software', 'hardware', 'networks?', 'networking', 'servers?', 'cyber\\w*', 'data cent(?:re|er)s?', 'erp', 'website', 'web portal', 'internet', 'lan', 'wan', 'wi-?fi', 'e-?government', 'e-?services', 'management information systems?', 'mis', 'database', 'cloud', 'biometric\\w*', 'cctv', 'telecom\\w*', 'ups'],
  'software-development': ['software', 'mobile app\\w*', 'web portal', 'website', 'web-?based', 'erp', 'management information systems?', 'information systems?', 'system development', 'e-?services', 'database'],
  cybersecurity: ['cyber\\w*', 'information security', 'penetration test\\w*', 'security audit', 'firewalls?', 'antivirus', 'anti-virus', 'siem', 'iso 27001', 'vulnerability'],
  networking: ['networks?', 'networking', 'lan', 'wan', 'wi-?fi', 'cabling', 'routers?', 'switches', 'fib(?:re|er)', 'connectivity', 'vsat', 'internet', 'bandwidth'],
  hardware: ['computers?', 'laptops?', 'desktops?', 'servers?', 'printers?', 'tablets?', 'projectors?', 'ups', 'scanners?', 'hardware', 'ict equipment', 'data storage', 'storage devices?'],
  'e-government': ['e-?government', 'e-?services', 'digiti[sz]\\w*', 'online systems?', 'records management', 'document management', 'automation', 'e-?payment', 'e-?citizen'],
  'world-bank': ['world bank', 'international development association', 'ibrd'],
  'donor-funded': ['world bank', 'international development association', 'ibrd', 'african development bank', 'afdb', 'undp', 'unicef', 'usaid', 'european union', 'giz', 'donor\\w*', 'development partners?'],
}

export function tagsFor({ title, description, buyer, category }) {
  const text = `${title} ${description ?? ''} ${category ?? ''}`.toLowerCase()
  const tags = new Set()
  for (const [tag, words] of Object.entries(RULES)) if (has(text, words)) tags.add(tag)
  if (/nita-?u|national information technology authority/i.test(buyer ?? '')) tags.add('nita-u')
  if (/kampala|kcca/i.test(`${buyer ?? ''} ${title}`)) tags.add('kampala')
  if (/consult/i.test(text) && (tags.has('ict') || tags.size > 0)) tags.add('ict-consultancy')
  // Only keep tenders with an ICT signal; "world-bank" or "kampala" alone is not ICT.
  const ictSignal = ['ict', 'software-development', 'cybersecurity', 'networking', 'hardware', 'e-government', 'nita-u'].some((t) => tags.has(t))
  if (!ictSignal) return []
  tags.add('ict')
  return [...tags]
}

const ENDED = /cancel|withdraw|unsuccessful|complete/i

export function toTender(r, now = Date.now()) {
  const t = r.tender ?? {}
  const title = (t.title ?? '').trim()
  const deadline = t.tenderPeriod?.endDate
  if (!title || !deadline || Number.isNaN(Date.parse(deadline))) return null
  if (Date.parse(deadline) <= now) return null
  if (ENDED.test(t.status ?? '')) return null
  const buyer = (r.buyer?.name ?? t.procuringEntity?.name ?? '').trim()
  const category = t.mainProcurementCategory
  const tags = tagsFor({ title, description: t.description, buyer, category })
  if (tags.length === 0) return null
  const docs = Array.isArray(t.documents) ? t.documents.filter((d) => d?.url) : []
  const notice = docs.find((d) => /notice/i.test(`${d.documentType ?? ''} ${d.title ?? ''}`)) ?? docs[0]
  return {
    id: String(r.ocid ?? r.id ?? title),
    title,
    buyer: buyer || 'Procuring entity not stated',
    method: t.procurementMethodDetails || t.procurementMethod || undefined,
    category: category || undefined,
    deadline: new Date(deadline).toISOString(),
    published: r.date ? new Date(r.date).toISOString() : t.tenderPeriod?.startDate ? new Date(t.tenderPeriod.startDate).toISOString() : undefined,
    value: typeof t.value?.amount === 'number' && t.value.amount > 0 ? t.value.amount : undefined,
    currency: t.value?.currency || undefined,
    url: notice?.url ?? PORTAL,
    tags,
  }
}

export function buildFeed(releases, now = Date.now()) {
  const byId = new Map()
  for (const r of releases) {
    const t = toTender(r, now)
    if (!t) continue
    // Later releases of the same process win, but keep earlier details they leave out.
    const old = byId.get(t.id)
    if (old) {
      const next = { ...old }
      for (const [k, v] of Object.entries(t)) if (v !== undefined && !(k === 'url' && v === PORTAL)) next[k] = v
      byId.set(t.id, next)
    } else byId.set(t.id, t)
  }
  return [...byId.values()].sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, MAX_TENDERS)
}

// Counts how many releases survive each filter, so a run that finds nothing
// says where the data stopped matching (printed in the Actions log).
export function funnel(releases, now = Date.now()) {
  const count = (obj, key) => { obj[key] = (obj[key] ?? 0) + 1 }
  const f = { releases: releases.length, withTender: 0, withTitle: 0, withEndDate: 0, endDateParses: 0, deadlineInFuture: 0, notEnded: 0, ictMatch: 0, releaseTags: {}, statuses: {}, endDateSamples: [], tenderKeys: [], futureTitles: [] }
  for (const r of releases) {
    for (const tag of Array.isArray(r.tag) ? r.tag : ['(none)']) count(f.releaseTags, tag)
    const t = r.tender
    if (!t) continue
    f.withTender++
    count(f.statuses, t.status ?? '(none)')
    if (f.tenderKeys.length === 0) f.tenderKeys = Object.keys(t)
    if (t.title && t.title.trim()) f.withTitle++
    const end = t.tenderPeriod?.endDate
    if (!end) continue
    f.withEndDate++
    if (f.endDateSamples.length < 5) f.endDateSamples.push(end)
    if (Number.isNaN(Date.parse(end))) continue
    f.endDateParses++
    if (Date.parse(end) <= now) continue
    f.deadlineInFuture++
    if (ENDED.test(t.status ?? '')) continue
    f.notEnded++
    if (f.futureTitles.length < 8) f.futureTitles.push((t.title ?? '').slice(0, 80))
    if (toTender(r, now)) f.ictMatch++
  }
  return f
}

async function main() {
  const fileArg = process.argv.indexOf('--file')
  let releases = []
  if (fileArg > -1) {
    releases = parseReleases(readFileSync(process.argv[fileArg + 1], 'utf8'))
  } else {
    for (const fy of fiscalYears()) {
      console.log(`Requesting export for ${fy}`)
      releases.push(...parseReleases(await exportFiscalYear(fy)))
    }
  }
  console.log(`Read ${releases.length} releases`)
  if (releases.length === 0) throw new Error('No releases in the PPDA data; keeping the existing feed')
  if (!releases.some((r) => r.tender?.title)) throw new Error('Releases have no tender titles, so the data format is not what this script expects; keeping the existing feed')

  console.log('Filter funnel: ' + JSON.stringify(funnel(releases)))
  const tenders = buildFeed(releases)
  const prev = JSON.parse(readFileSync(OUT, 'utf8'))
  const same = JSON.stringify(prev.tenders) === JSON.stringify(tenders)
  const next = { updatedAt: same && prev.updatedAt ? prev.updatedAt : new Date().toISOString(), source: SOURCE, tenders }
  writeFileSync(OUT, JSON.stringify(next, null, 2) + '\n')
  console.log(`${tenders.length} open ICT tenders${same ? ' (unchanged)' : ''}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.message)
    process.exit(1)
  })
}
