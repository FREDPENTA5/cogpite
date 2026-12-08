// Refreshes the two Uganda data files used by cogpite.com/uganda-tenders:
//
//   web/data/uganda-tenders.json  open ICT tenders from three live sources:
//       - Uganda e-GP portal (egpuganda.go.ug), the current government system
//       - World Bank procurement notices for Uganda
//       - PPDA open contracting data (only when it lists an open tender)
//   web/data/uganda-awards.json   recently awarded ICT contracts, from PPDA
//       open contracting data (Government Procurement Portal, ODC-By)
//
//   node web/scripts/update-uganda-tenders.mjs
//
// A source that fails keeps its previous entries, so one site being down does
// not empty a page. The job only fails when every source failed.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { buildAwards } from './uganda-feed/awards.mjs'
import { exportFiscalYear, fetchEgp, fetchWorldBank, fiscalYears, funnel, parseReleases, ppdaTenders } from './uganda-feed/sources.mjs'

const DATA = join(dirname(fileURLToPath(import.meta.url)), '..', 'data')
const TENDERS_OUT = join(DATA, 'uganda-tenders.json')
const AWARDS_OUT = join(DATA, 'uganda-awards.json')
const MAX_TENDERS = 400
const TENDER_SOURCE = 'Uganda e-GP portal (egpuganda.go.ug), World Bank procurement notices and PPDA open contracting data (ODC-By)'
const AWARD_SOURCE = 'PPDA Government Procurement Portal, open contracting data (ODC-By)'

const read = (path, fallback) => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback)
const log = (m) => console.log(m)

async function main() {
  const now = Date.now()
  const prev = read(TENDERS_OUT, { updatedAt: null, tenders: [] })
  const prevAwards = read(AWARDS_OUT, { updatedAt: null, awards: [] })
  const status = {}
  const bySource = {}

  const attempt = async (name, fn) => {
    try {
      bySource[name] = await fn()
      status[name] = { ok: true, count: bySource[name].length }
    } catch (e) {
      console.error(`${name} failed: ${e.message}`)
      // Keep what this source gave last time, minus tenders that have since closed.
      bySource[name] = (prev.tenders ?? []).filter((t) => t.source === name && Date.parse(t.deadline) > now)
      status[name] = { ok: false, count: bySource[name].length }
    }
  }

  await attempt('egp', () => fetchEgp({ now, log }))
  await attempt('wb', () => fetchWorldBank({ now, log }))

  let awards = null
  await attempt('ppda', async () => {
    const releases = []
    for (const fy of fiscalYears(new Date(now), 2)) {
      log(`Requesting PPDA export for ${fy}`)
      releases.push(...parseReleases(await exportFiscalYear(fy)))
    }
    log(`PPDA: read ${releases.length} releases`)
    if (releases.length === 0) throw new Error('No releases in the PPDA data')
    if (!releases.some((r) => r.tender?.title)) throw new Error('Releases have no tender titles, so the data format is not what this script expects')
    log('PPDA tender filter funnel: ' + JSON.stringify(funnel(releases, now)))
    awards = buildAwards(releases, now)
    log(`PPDA: ${awards.length} ICT awards in the last 12 months`)
    return ppdaTenders(releases, now)
  })

  if (!Object.values(status).some((s) => s.ok)) throw new Error('Every source failed; keeping the existing feeds')

  const tenders = Object.values(bySource).flat().sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, MAX_TENDERS)
  for (const t of tenders.slice(0, 40)) log(`  open: [${t.source}] ${t.title.slice(0, 80)} | ${t.buyer.slice(0, 40)} | ${t.deadline.slice(0, 10)}`)
  log(`Sources: ${JSON.stringify(status)}`)

  // Keep the old timestamp when nothing changed, so an unchanged day makes no commit.
  const write = (path, prevDoc, body) => {
    const { updatedAt, ...rest } = prevDoc
    const unchanged = updatedAt && JSON.stringify(rest) === JSON.stringify(body)
    writeFileSync(path, JSON.stringify({ updatedAt: unchanged ? updatedAt : new Date(now).toISOString(), ...body }, null, 2) + '\n')
  }

  write(TENDERS_OUT, prev, { source: TENDER_SOURCE, sources: status, tenders })
  log(`${tenders.length} open ICT tenders`)

  if (awards) {
    write(AWARDS_OUT, prevAwards, { source: AWARD_SOURCE, awards })
    log(`${awards.length} awarded ICT contracts`)
  }
}

main().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
