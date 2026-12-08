// Fetchers for East African live tender sources. Each returns tenders in
// the shape web/lib/uganda.ts expects, already filtered to open ICT notices.
import { tagsFor } from './ict.mjs'
import { decode, endOfDayKampala, iso } from './text.mjs'

const UA = 'cogpite-tender-feed/1.0 (+https://cogpite.com)'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const MAX_TENDERS_PER_SOURCE = 400

// Retries transient network/timeout errors and 429/5xx HTTP statuses with
// exponential backoff and jitter so flaky government portals don't fail a run.
export async function fetchWithRetry(url, init = {}, { retries = 3, baseDelayMs = 1500, timeoutMs = 60_000, fetchImpl = fetch } = {}) {
  let lastErr
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const signal = init.signal ?? AbortSignal.timeout(timeoutMs)
      const res = await fetchImpl(url, { ...init, signal })
      if ((res.status === 429 || res.status >= 500) && attempt < retries) {
        await res.body?.cancel?.().catch(() => {})
        await sleep(baseDelayMs * 2 ** attempt + Math.floor(Math.random() * 250))
        continue
      }
      return res
    } catch (err) {
      lastErr = err
      if (attempt >= retries) break
      await sleep(baseDelayMs * 2 ** attempt + Math.floor(Math.random() * 250))
    }
  }
  throw lastErr
}

// ---------------------------------------------------------------------------
// e-GP, Uganda's electronic government procurement portal (egpuganda.go.ug).
// Its public Bid Notices page fills a table from a JSON endpoint; this reads
// the same endpoint the page itself uses, once a day.
// ---------------------------------------------------------------------------
export const EGP = 'https://egpuganda.go.ug'

export function egpToTender(row, now = Date.now()) {
  const title = decode(row?.subject_procurement)
  const deadline = endOfDayKampala(row?.submission_deadline)
  if (!title || !deadline || Date.parse(deadline) <= now) return null
  const buyer = decode(row.procurement_name)
  const category = row.proc_types?.title ? decode(row.proc_types.title) : undefined
  const tags = tagsFor({ title, buyer, category })
  if (tags.length === 0) return null
  const digits = String(row.id ?? '').replace(/\D/g, '') || String(row.procurement_ref ?? title)
  const link = `${row.action_links ?? ''} ${row.procuring_entity ?? ''}`.match(/https:\/\/egpuganda\.go\.ug\/index\/[A-Za-z0-9_]+/)?.[0]
  return {
    id: `egp:${digits}`,
    title,
    buyer: buyer || 'Procuring entity not stated',
    category,
    deadline,
    published: iso(row.created_at),
    url: link ?? `${EGP}/bid-notices`,
    tags,
    source: 'egp',
  }
}

export async function fetchEgp({ now = Date.now(), log = () => {} } = {}) {
  const jar = {}
  const keep = (res) => {
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const [pair] = c.split(';')
      const i = pair.indexOf('=')
      if (i > 0) jar[pair.slice(0, i)] = pair.slice(i + 1)
    }
  }
  const cookie = () => Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ')

  const page = await fetchWithRetry(`${EGP}/bid-notices`, { headers: { 'user-agent': UA } }, { timeoutMs: 90_000 })
  if (!page.ok) throw new Error(`e-GP bid notices page: HTTP ${page.status}`)
  keep(page)
  const token = (await page.text()).match(/_token:\s*"([^"]+)"/)?.[1]
  if (!token) throw new Error('e-GP page has no form token, so the page changed shape')

  const columns = ['procuring_entity', 'type', 'procurement_subject', 'published_date', 'deadline_date', 'action_links']
  const rows = []
  let total = Infinity
  for (let start = 0; start < 2000 && rows.length < total; start += 200) {
    const body = new URLSearchParams({ draw: '1', start: String(start), length: '200', 'search[value]': '', 'search[regex]': 'false', 'order[0][column]': '4', 'order[0][dir]': 'asc', scope: 'current', _token: token })
    columns.forEach((c, i) => {
      body.set(`columns[${i}][data]`, c)
      body.set(`columns[${i}][name]`, '')
      body.set(`columns[${i}][searchable]`, 'true')
      body.set(`columns[${i}][orderable]`, 'true')
      body.set(`columns[${i}][search][value]`, '')
      body.set(`columns[${i}][search][regex]`, 'false')
    })
    const res = await fetchWithRetry(`${EGP}/public-bids/api-archived-notices/ajax`, {
      method: 'POST',
      headers: { 'user-agent': UA, 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8', 'x-requested-with': 'XMLHttpRequest', 'x-csrf-token': token, accept: 'application/json', cookie: cookie(), referer: `${EGP}/bid-notices` },
      body,
    }, { timeoutMs: 90_000 })
    if (!res.ok) throw new Error(`e-GP notices endpoint: HTTP ${res.status}`)
    const json = await res.json()
    if (!Array.isArray(json.data)) throw new Error('e-GP notices endpoint returned no data array')
    total = Number(json.recordsTotal) || 0
    rows.push(...json.data)
    if (json.data.length === 0) break
    await sleep(500)
  }
  const tenders = rows.map((r) => egpToTender(r, now)).filter(Boolean)
  log(`e-GP: ${rows.length} open notices, ${tenders.length} ICT`)
  return dedupe(tenders)
}

// ---------------------------------------------------------------------------
// World Bank procurement notices (Uganda, Kenya, Rwanda, Tanzania).
// ---------------------------------------------------------------------------
export const WB_API = 'https://search.worldbank.org/api/v2/procnotices'
const WB_FIELDS = ['id', 'notice_type', 'notice_status', 'noticedate', 'submission_date', 'submission_deadline_date', 'submission_deadline_time', 'project_id', 'project_name', 'bid_description', 'procurement_group', 'procurement_method_name', 'contact_organization']
const WB_CATEGORY = { GO: 'Goods', CS: 'Consulting services', NC: 'Non-consulting services', CW: 'Works' }
// Notices without a bid deadline (general notices, awards) are not open tenders.
const WB_OPEN_TYPE = /bid|expression|prequalif|proposal|quotation/i
const WB_NOT_OPEN = /award|general procurement/i
// A deadline years away is almost always a typing error in the notice.
const WB_MAX_AHEAD_DAYS = 270

export function wbToTender(n, now = Date.now(), { country = 'uganda' } = {}) {
  const title = decode(n?.bid_description)
  const date = String(n?.submission_deadline_date ?? '').slice(0, 10)
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null
  if (!WB_OPEN_TYPE.test(n.notice_type ?? '') || WB_NOT_OPEN.test(n.notice_type ?? '')) return null
  if (n.notice_status && !/publish/i.test(n.notice_status)) return null
  const time = /^\d{1,2}:\d{2}$/.test(n.submission_deadline_time ?? '') ? n.submission_deadline_time.padStart(5, '0') : null
  const deadline = time ? iso(`${date}T${time}:00+03:00`) : endOfDayKampala(date)
  if (!deadline) return null
  const t = Date.parse(deadline)
  if (t <= now || t > now + WB_MAX_AHEAD_DAYS * 86_400_000) return null
  const category = WB_CATEGORY[n.procurement_group] ?? undefined
  const buyer = decode(n.contact_organization) || decode(n.project_name)
  const tags = tagsFor({ title, buyer, category, country })
  if (tags.length === 0) return null
  return {
    id: `wb:${n.id}`,
    title,
    buyer: buyer || 'Procuring entity not stated',
    method: decode(n.procurement_method_name) || undefined,
    category,
    deadline,
    published: iso(n.submission_date) ?? iso(n.noticedate),
    url: `https://projects.worldbank.org/en/projects-operations/procurement-detail/${n.id}`,
    tags: [...new Set([...tags, 'world-bank', 'donor-funded'])],
    source: 'wb',
  }
}

export async function fetchWorldBank({ country = 'Uganda', countrySlug = 'uganda', now = Date.now(), log = () => {} } = {}) {
  // Newest deadlines first, so every notice that is still open is in the first rows.
  const url = `${WB_API}?format=json&rows=500&project_ctry_name_exact=${encodeURIComponent(country)}&srt=submission_deadline_date&order=desc&fl=${WB_FIELDS.join(',')}`
  const res = await fetchWithRetry(url, { headers: { 'user-agent': UA, accept: 'application/json' } }, { timeoutMs: 90_000 })
  if (!res.ok) throw new Error(`World Bank ${country} notices: HTTP ${res.status}`)
  const json = JSON.parse(await res.text())
  if (!Array.isArray(json.procnotices)) throw new Error(`World Bank ${country} notices returned no procnotices array`)
  const tenders = json.procnotices.map((n) => wbToTender(n, now, { country: countrySlug })).filter(Boolean)
  log(`World Bank (${country}): ${json.procnotices.length} notices read (of ${json.total}), ${tenders.length} open ICT`)
  return dedupe(tenders)
}

// ---------------------------------------------------------------------------
// Kenya Public Procurement Information Portal (tenders.go.ke).
// ---------------------------------------------------------------------------
export const PPIP_API = 'https://tenders.go.ke/api/active-tenders'
const PPIP_MAX_PAGES = 15

export function ppipToTender(row, now = Date.now()) {
  if (!row || Number(row.terminated) === 1) return null
  const title = decode(row.title)
  const rawClose = String(row.close_at ?? '').trim()
  const deadline = /^\d{4}-\d{2}-\d{2}$/.test(rawClose)
    ? endOfDayKampala(rawClose)
    : /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(rawClose)
      ? iso(`${rawClose.replace(' ', 'T').slice(0, 19)}+03:00`)
      : iso(rawClose)
  if (!title || !deadline || Date.parse(deadline) <= now) return null
  const buyer = decode(row.pe?.name)
  const category = decode(row.procurement_category?.title) || undefined
  const description = decode(row.description) || undefined
  const tags = tagsFor({ title, description, buyer, category, country: 'kenya' })
  if (tags.length === 0) return null
  const id = String(row.id ?? '').trim()
  if (!id) return null
  const rawPub = String(row.published_at ?? '').trim()
  const published = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(rawPub)
    ? iso(`${rawPub.replace(' ', 'T').slice(0, 19)}+03:00`)
    : iso(rawPub)
  return {
    id: `ppip:${id}`,
    title,
    buyer: buyer || 'Procuring entity not stated',
    method: decode(row.procurement_method?.title) || undefined,
    category,
    deadline,
    published,
    url: `https://tenders.go.ke/tenders/${encodeURIComponent(id)}`,
    tags,
    source: 'ppip',
  }
}

export async function fetchKenyaPpip({ now = Date.now(), log = () => {} } = {}) {
  const rows = []
  let lastPage = 1
  for (let page = 1; page <= lastPage && page <= PPIP_MAX_PAGES; page++) {
    const res = await fetchWithRetry(`${PPIP_API}?perpage=100&page=${page}`, {
      headers: { 'user-agent': UA, accept: 'application/json' },
    }, { timeoutMs: 60_000 })
    if (!res.ok) throw new Error(`Kenya PPIP page ${page}: HTTP ${res.status}`)
    const json = await res.json()
    if (!Array.isArray(json.data)) throw new Error('Kenya PPIP returned no data array')
    lastPage = Number(json.last_page) || 1
    rows.push(...json.data)
    if (json.data.length === 0) break
    if (page < lastPage && page < PPIP_MAX_PAGES) await sleep(300)
  }
  const tenders = rows.map((r) => ppipToTender(r, now)).filter(Boolean)
  log(`Kenya PPIP: ${rows.length} active notices read, ${tenders.length} open ICT`)
  return dedupe(tenders)
}

// ---------------------------------------------------------------------------
// PPDA open contracting data (OCDS export of the Government Procurement
// Portal, ODC-By). It holds finished procurements, so it feeds the awards
// pages; open tenders are only taken from it when it has any.
// ---------------------------------------------------------------------------
export const PPDA_API = 'https://cdn.ppda.go.ug/api/open-data/v2/ocds/'

// Uganda's fiscal year runs 1 July to 30 June and PPDA names it by its first year.
export function fiscalYears(now = new Date(), count = 2) {
  const y = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1
  return Array.from({ length: count }, (_, i) => `${y - i}-${y - i + 1}`)
}

export async function exportFiscalYear(fy) {
  const headers = { 'content-type': 'application/json', accept: 'application/json', 'user-agent': UA }
  const res = await fetchWithRetry(`${PPDA_API}exports`, { method: 'POST', headers, body: JSON.stringify({ fy, format: 'json' }) }, { timeoutMs: 45_000 })
  if (!res.ok) throw new Error(`Creating export for ${fy} failed: HTTP ${res.status}`)
  let job = await res.json()
  for (let i = 0; i < 40 && !job.download_url; i++) {
    if (!job.status_url) throw new Error(`Export for ${fy} gave no status_url: ${JSON.stringify(job).slice(0, 200)}`)
    if (/fail|error/i.test(job.status ?? '')) throw new Error(`Export for ${fy} failed: ${job.status}`)
    await sleep(30_000)
    const poll = await fetchWithRetry(job.status_url, { headers }, { timeoutMs: 45_000 })
    if (!poll.ok) throw new Error(`Polling export for ${fy} failed: HTTP ${poll.status}`)
    job = await poll.json()
  }
  if (!job.download_url) throw new Error(`Export for ${fy} did not finish in time`)
  const file = await fetchWithRetry(job.download_url, { headers }, { timeoutMs: 90_000 })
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

const ENDED = /cancel|withdraw|unsuccessful|complete/i
const PORTAL = 'https://gpp.ppda.go.ug/'

export function ppdaToTender(r, now = Date.now()) {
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
    id: `ppda:${r.ocid ?? r.id ?? title}`,
    title,
    buyer: buyer || 'Procuring entity not stated',
    method: t.procurementMethodDetails || t.procurementMethod || undefined,
    category: category || undefined,
    deadline: new Date(deadline).toISOString(),
    published: iso(r.date) ?? iso(t.tenderPeriod?.startDate),
    value: typeof t.value?.amount === 'number' && t.value.amount > 0 ? t.value.amount : undefined,
    currency: t.value?.currency || undefined,
    url: notice?.url ?? PORTAL,
    tags,
    source: 'ppda',
  }
}

export function ppdaTenders(releases, now = Date.now()) {
  return dedupe(releases.map((r) => ppdaToTender(r, now)).filter(Boolean))
}

// Counts how many releases survive each filter, so a run that finds nothing
// says where the data stopped matching (printed in the Actions log).
export function funnel(releases, now = Date.now()) {
  const f = { releases: releases.length, withTender: 0, deadlineInFuture: 0, notEnded: 0, ictMatch: 0, statuses: {} }
  for (const r of releases) {
    const t = r.tender
    if (!t) continue
    f.withTender++
    f.statuses[t.status ?? '(none)'] = (f.statuses[t.status ?? '(none)'] ?? 0) + 1
    const end = Date.parse(t.tenderPeriod?.endDate ?? '')
    if (Number.isNaN(end) || end <= now) continue
    f.deadlineInFuture++
    if (ENDED.test(t.status ?? '')) continue
    f.notEnded++
    if (ppdaToTender(r, now)) f.ictMatch++
  }
  return f
}

// Later notices of the same process win, but keep details they leave out.
function dedupe(list) {
  const byId = new Map()
  for (const t of list) {
    const old = byId.get(t.id)
    if (!old) { byId.set(t.id, t); continue }
    const next = { ...old }
    for (const [k, v] of Object.entries(t)) if (v !== undefined && !(k === 'url' && v === PORTAL)) next[k] = v
    byId.set(t.id, next)
  }
  return [...byId.values()].sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, MAX_TENDERS_PER_SOURCE)
}
