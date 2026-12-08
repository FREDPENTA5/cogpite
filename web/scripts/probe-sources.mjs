// One-off probe, run from GitHub Actions (the runner can reach these sites, the
// authoring sandbox cannot). Prints what each Uganda tender source returns so
// the feed code can be written against real data. Not part of the daily job.
const UA = 'cogpite-tender-feed/1.0 (+https://cogpite.com)'
const cut = (v, n = 900) => { const s = typeof v === 'string' ? v : JSON.stringify(v); return s.length > n ? s.slice(0, n) + '...' : s }
const probe = async (name, fn) => { console.log(`\n=== ${name}`); try { await fn() } catch (e) { console.log('ERROR', e.message) } }
const get = (url, init = {}) => fetch(url, { headers: { 'user-agent': UA, accept: 'application/json, text/html;q=0.8, */*;q=0.5' }, signal: AbortSignal.timeout(120_000), ...init })
const strip = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()

await probe('World Bank search API, country filter variants', async () => {
  const base = 'https://search.worldbank.org/api/v2/procnotices?format=json&rows=3&fl=id,project_ctry_name,notice_type,submission_deadline_date,notice_status'
  for (const q of ['project_ctry_name_exact=Uganda', 'countrycode_exact=UG', 'qterm=Uganda', 'project_ctry_name=Uganda', 'fq=project_ctry_name_exact:Uganda', 'countryname_exact=Uganda', 'ctry_exact=Uganda']) {
    try {
      const res = await get(`${base}&${q}`)
      const text = await res.text()
      let info
      try { const j = JSON.parse(text); info = { total: j.total, ctry: [...new Set((j.procnotices ?? []).map((n) => n.project_ctry_name))].join('|'), first: (j.procnotices ?? [])[0]?.id } } catch { info = cut(text, 200) }
      console.log(q, '->', res.status, JSON.stringify(info))
    } catch (e) { console.log(q, 'ERROR', e.message) }
  }
})

await probe('egpuganda.go.ug pages', async () => {
  const seen = []
  for (const path of ['/', '/bid-notices/supplies', '/bid-notices/works']) {
    const t0 = Date.now()
    try {
      const res = await get('https://egpuganda.go.ug' + path)
      const html = await res.text()
      const links = [...html.matchAll(/<a[^>]+href=["']([^"']*\/index\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map((m) => [m[1], strip(m[2]).slice(0, 110)])
      console.log(`\n${path} status ${res.status} bytes ${html.length} ms ${Date.now() - t0} notice links ${links.length}`)
      console.log('first links', cut(links.slice(0, 8), 1400))
      const rows = [...html.matchAll(/<tr[\s\S]*?<\/tr>/gi)].map((m) => strip(m[0]).slice(0, 220)).filter(Boolean)
      console.log('table rows', rows.length, cut(rows.slice(0, 6), 1500))
      const inline = [...html.matchAll(/<script(?![^>]+src)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).filter((s) => /ajax|url\s*:|datatable|fetch\(/i.test(s))
      console.log('inline scripts with ajax', inline.length, cut(inline.map((s) => s.replace(/\s+/g, ' ').slice(0, 700)), 1800))
      for (const l of links) if (!seen.length) seen.push(l[0])
    } catch (e) { console.log(path, 'ERROR', e.message, 'ms', Date.now() - t0) }
  }
  if (seen[0]) {
    const url = seen[0].startsWith('http') ? seen[0] : 'https://egpuganda.go.ug' + seen[0]
    const res = await get(url)
    console.log('\nnotice page', url, res.status)
    console.log(cut(strip(await res.text()), 1800))
  }
})
