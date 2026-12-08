// One-off probe, run from GitHub Actions (the runner can reach these sites, the
// authoring sandbox cannot). Not part of the daily job.
const UA = 'cogpite-tender-feed/1.0 (+https://cogpite.com)'
const cut = (v, n = 900) => { const s = typeof v === 'string' ? v : JSON.stringify(v); return s.length > n ? s.slice(0, n) + '...' : s }
const strip = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
const jar = {}
const keep = (res) => { for (const c of res.headers.getSetCookie?.() ?? []) { const [pair] = c.split(';'); const i = pair.indexOf('='); jar[pair.slice(0, i)] = pair.slice(i + 1) } }
const cookie = () => Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ')

try {
  console.log('=== e-GP current bid notices via the portal table endpoint')
  const page = await fetch('https://egpuganda.go.ug/bid-notices', { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(120_000) })
  keep(page)
  const html = await page.text()
  const token = html.match(/_token:\s*"([^"]+)"/)?.[1]
  console.log('page', page.status, 'token', token ? 'found' : 'MISSING', 'cookies', Object.keys(jar).join(','))
  const cols = ['procuring_entity', 'type', 'procurement_subject', 'published_date', 'deadline_date', 'action_links']
  const body = new URLSearchParams({ draw: '1', start: '0', length: '500', 'search[value]': '', 'search[regex]': 'false', 'order[0][column]': '4', 'order[0][dir]': 'asc', scope: 'current', _token: token ?? '' })
  cols.forEach((c, i) => { body.set(`columns[${i}][data]`, c); body.set(`columns[${i}][name]`, ''); body.set(`columns[${i}][searchable]`, 'true'); body.set(`columns[${i}][orderable]`, 'true'); body.set(`columns[${i}][search][value]`, ''); body.set(`columns[${i}][search][regex]`, 'false') })
  const res = await fetch('https://egpuganda.go.ug/public-bids/api-archived-notices/ajax', {
    method: 'POST',
    headers: { 'user-agent': UA, 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8', 'x-requested-with': 'XMLHttpRequest', 'x-csrf-token': token ?? '', accept: 'application/json, text/javascript, */*; q=0.01', cookie: cookie(), referer: 'https://egpuganda.go.ug/bid-notices' },
    body,
    signal: AbortSignal.timeout(120_000),
  })
  const text = await res.text()
  console.log('ajax status', res.status, res.headers.get('content-type'), 'bytes', text.length)
  try {
    const j = JSON.parse(text)
    console.log('keys', Object.keys(j).join(','), 'recordsTotal', j.recordsTotal, 'recordsFiltered', j.recordsFiltered, 'rows', j.data?.length)
    console.log('first rows', cut(j.data?.slice(0, 3), 2500))
    console.log('deadlines sample', cut((j.data ?? []).slice(0, 12).map((r) => [r.published_date, r.deadline_date]), 500))
    console.log('types', cut([...new Set((j.data ?? []).map((r) => r.type))], 300))
  } catch { console.log('not json:', cut(text, 600)) }

  console.log('\n=== one notice page, fields near the deadline')
  const first = html.match(/https:\/\/egpuganda\.go\.ug\/index\/[^"']+/)?.[0]
  if (first) {
    const r = await fetch(first, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(120_000) })
    const t = strip(await r.text())
    const i = t.search(/deadline|closing|submission/i)
    console.log(first, r.status, 'bytes', t.length, 'first match at', i)
    console.log(cut(t.slice(Math.max(0, i - 300), i + 900), 1300))
  }
} catch (e) { console.log('ERROR', e.message) }
