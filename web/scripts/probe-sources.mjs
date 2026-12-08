// One-off probe, run from GitHub Actions (the runner can reach these sites, the
// authoring sandbox cannot). Prints what each Uganda tender source returns so
// the feed code can be written against real data. Not part of the daily job.
import { exportFiscalYear, fiscalYears, parseReleases, tagsFor } from './update-uganda-tenders.mjs'

const UA = 'cogpite-tender-feed/1.0 (+https://cogpite.com)'
const cut = (v, n = 900) => { const s = typeof v === 'string' ? v : JSON.stringify(v); return s.length > n ? s.slice(0, n) + '...' : s }
const probe = async (name, fn) => { console.log(`\n=== ${name}`); try { await fn() } catch (e) { console.log('ERROR', e.message) } }
const get = (url, init = {}) => fetch(url, { headers: { 'user-agent': UA, accept: 'application/json, text/html;q=0.8, */*;q=0.5' }, signal: AbortSignal.timeout(60_000), ...init })
const day = (s) => { const t = Date.parse(String(s ?? '').replace(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/, '$1 $2 $3')); return Number.isNaN(t) ? null : t }
const now = Date.now()

await probe('PPDA awards and contracts', async () => {
  const releases = []
  for (const fy of fiscalYears()) releases.push(...parseReleases(await exportFiscalYear(fy)))
  const withAwards = releases.filter((r) => Array.isArray(r.awards) && r.awards.length)
  const withContracts = releases.filter((r) => Array.isArray(r.contracts) && r.contracts.length)
  console.log('releases', releases.length, 'with awards', withAwards.length, 'with contracts', withContracts.length)
  console.log('release keys', Object.keys(withAwards[0] ?? {}).join(','))
  console.log('award keys', Object.keys(withAwards[0]?.awards?.[0] ?? {}).join(','))
  console.log('contract keys', Object.keys(withContracts[0]?.contracts?.[0] ?? {}).join(','))
  console.log('sample award release', cut({ ocid: withAwards[0]?.ocid, date: withAwards[0]?.date, buyer: withAwards[0]?.buyer, tender: withAwards[0]?.tender && { title: withAwards[0].tender.title, status: withAwards[0].tender.status, procurementMethod: withAwards[0].tender.procurementMethod }, awards: withAwards[0]?.awards }, 1800))
  console.log('sample contract', cut(withContracts[0]?.contracts?.[0], 900))
  const dates = withAwards.flatMap((r) => r.awards.map((a) => a.date)).filter(Boolean).sort()
  console.log('award dates min/max', dates[0], dates[dates.length - 1], 'count', dates.length)
  const titleOf = (r, a) => a.title || r.tender?.title || r.planning?.budget?.description || ''
  let ict = 0, noTitle = 0
  const samples = []
  for (const r of withAwards) for (const a of r.awards) {
    const title = titleOf(r, a)
    if (!title) { noTitle++; continue }
    if (tagsFor({ title, description: a.description, buyer: r.buyer?.name }).length) {
      ict++
      if (samples.length < 6) samples.push({ title: title.slice(0, 90), buyer: r.buyer?.name, supplier: a.suppliers?.map((s) => s.name).join('; '), amount: a.value?.amount, currency: a.value?.currency, date: a.date, status: a.status })
    }
  }
  console.log('awards total', dates.length, 'without any title', noTitle, 'ICT matches', ict)
  console.log('ICT samples', cut(samples, 2200))
})

await probe('World Bank procurement notices (datacatalogapi)', async () => {
  const url = 'https://datacatalogapi.worldbank.org/dexapps/fone/api/apiservice?datasetId=DS00979&resourceId=RS00909&top=1000&type=json&country_name=Uganda'
  const res = await get(url)
  console.log('status', res.status, res.headers.get('content-type'))
  const text = await res.text()
  console.log('bytes', text.length, 'head', cut(text, 400))
  const json = JSON.parse(text)
  const rows = Array.isArray(json) ? json : json.data ?? json.value ?? json.results ?? []
  console.log('top level keys', Array.isArray(json) ? '(array)' : Object.keys(json).join(','), 'rows', rows.length)
  console.log('row keys', Object.keys(rows[0] ?? {}).join(','))
  console.log('countries', [...new Set(rows.map((r) => r.country_name))].slice(0, 6).join('|'))
  const future = rows.filter((r) => (day(r.deadline_date) ?? 0) > now)
  console.log('rows with future deadline', future.length, 'newest publication', rows.map((r) => r.publication_date).sort().pop())
  console.log('future samples', cut(future.slice(0, 4), 2200))
  console.log('notice types', cut([...new Set(rows.map((r) => r.notice_type))], 300))
})

await probe('World Bank procurement notices (search.worldbank.org v2)', async () => {
  const res = await get('https://search.worldbank.org/api/v2/procnotices?format=json&rows=5&countryshortname_exact=Uganda&srt=submission_deadline_date&order=desc')
  console.log('status', res.status, res.headers.get('content-type'))
  console.log(cut(await res.text(), 1500))
})

await probe('egpuganda.go.ug', async () => {
  for (const path of ['/robots.txt', '/bid-notices', '/bid-notices/supplies']) {
    const res = await get('https://egpuganda.go.ug' + path)
    const text = await res.text()
    console.log(`\n${path} status`, res.status, res.headers.get('content-type'), 'bytes', text.length)
    if (path === '/robots.txt') { console.log(cut(text, 800)); continue }
    console.log('table rows', (text.match(/<tr[\s>]/gi) ?? []).length, 'script srcs', cut([...text.matchAll(/<script[^>]+src=["']([^"']+)/gi)].map((m) => m[1]), 500))
    console.log('api-like urls', cut([...new Set([...text.matchAll(/["'(]((?:https?:)?\/\/?[^"')\s]*(?:api|ajax|json|datatable|fetch)[^"')\s]*)/gi)].map((m) => m[1]))].slice(0, 15), 900))
    console.log('body text', cut(text.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 1500), 1500))
  }
})
