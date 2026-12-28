// Refreshes the Uganda and East Africa tender feeds used by cogpite.com:
//
//   web/data/uganda-tenders.json       open ICT tenders for Uganda (e-GP, World Bank, PPDA)
//   web/data/uganda-awards.json        recently awarded ICT contracts in Uganda (PPDA OCDS)
//   web/data/east-africa-tenders.json  open ICT tenders for Kenya (PPIP + World Bank),
//                                      Rwanda (World Bank), and Tanzania (World Bank)
//
//   node web/scripts/update-uganda-tenders.mjs
//
// A source that fails keeps its previous entries, so one site being down does
// not empty a page. The job only fails when every Uganda source failed.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { buildAwards } from './uganda-feed/awards.mjs'
import { exportFiscalYear, fetchEgp, fetchKenyaPpip, fetchWorldBank, fiscalYears, funnel, parseReleases, ppdaTenders } from './uganda-feed/sources.mjs'

const DATA = join(dirname(fileURLToPath(import.meta.url)), '..', 'data')
const TENDERS_OUT = join(DATA, 'uganda-tenders.json')
const AWARDS_OUT = join(DATA, 'uganda-awards.json')
const EA_OUT = join(DATA, 'east-africa-tenders.json')
const MAX_TENDERS = 400
const TENDER_SOURCE = 'Uganda e-GP portal (egpuganda.go.ug), World Bank procurement notices and PPDA open contracting data (ODC-By)'
const AWARD_SOURCE = 'PPDA Government Procurement Portal, open contracting data (ODC-By)'

const read = (path, fallback) => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback)
const log = (m) => console.log(m)

// Keep the old timestamp when nothing changed, so an unchanged day makes no commit.
function writeIfChanged(path, prevDoc, body, now) {
  const { updatedAt, ...rest } = prevDoc ?? {}
  const unchanged = Boolean(updatedAt) && JSON.stringify(rest) === JSON.stringify(body)
  const nextUpdatedAt = unchanged ? updatedAt : new Date(now).toISOString()
  writeFileSync(path, JSON.stringify({ updatedAt: nextUpdatedAt, ...body }, null, 2) + '\n')
  return nextUpdatedAt
}

async function attemptSources(prevTenders, specs, now) {
  const status = {}
  const bySource = {}
  for (const [name, fn] of specs) {
    try {
      bySource[name] = await fn()
      status[name] = { ok: true, count: bySource[name].length }
    } catch (e) {
      console.error(`${name} failed: ${e.message}`)
      bySource[name] = (prevTenders ?? []).filter((t) => t.source === name && Date.parse(t.deadline) > now)
      status[name] = { ok: false, count: bySource[name].length }
    }
  }
  const tenders = Object.values(bySource).flat().sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, MAX_TENDERS)
  return { status, tenders }
}

async function main() {
  const now = Date.now()
  const prev = read(TENDERS_OUT, { updatedAt: null, tenders: [] })
  const prevAwards = read(AWARDS_OUT, { updatedAt: null, awards: [] })
  const prevEa = read(EA_OUT, { updatedAt: null, countries: {} })

  let awards = null
  let missedYear = false
  const { status, tenders } = await attemptSources(
    prev.tenders,
    [
      ['egp', () => fetchEgp({ now, log })],
      ['wb', () => fetchWorldBank({ country: 'Uganda', countrySlug: 'uganda', now, log })],
      [
        'ppda',
        async () => {
          const releases = []
          for (const fy of fiscalYears(new Date(now), 2)) {
            log(`Requesting PPDA export for ${fy}`)
            try {
              releases.push(...parseReleases(await exportFiscalYear(fy)))
            } catch (err) {
              console.error(`PPDA export for ${fy} failed: ${err.message}`)
              missedYear = true
            }
          }
          log(`PPDA: read ${releases.length} releases`)
          if (releases.length === 0) throw new Error('No releases in the PPDA data')
          if (!releases.some((r) => r.tender?.title)) throw new Error('Releases have no tender titles, so the data format is not what this script expects')
          log('PPDA tender filter funnel: ' + JSON.stringify(funnel(releases, now)))
          awards = buildAwards(releases, now)
          log(`PPDA: ${awards.length} ICT awards in the last 12 months`)
          return ppdaTenders(releases, now)
        },
      ],
    ],
    now,
  )

  if (!Object.values(status).some((s) => s.ok)) throw new Error('Every Uganda source failed; keeping the existing feeds')

  for (const t of tenders.slice(0, 40)) log(`  open: [${t.source}] ${t.title.slice(0, 80)} | ${t.buyer.slice(0, 40)} | ${t.deadline.slice(0, 10)}`)
  log(`Uganda sources: ${JSON.stringify(status)}`)

  writeIfChanged(TENDERS_OUT, prev, { source: TENDER_SOURCE, sources: status, tenders }, now)
  log(`${tenders.length} open Uganda ICT tenders`)

  // A year that failed to download would wipe most of the awards, so keep the fuller list we had.
  if (awards && missedYear && awards.length < prevAwards.awards.length) {
    log(`PPDA awards incomplete (${awards.length}), keeping the previous ${prevAwards.awards.length}`)
  } else if (awards) {
    writeIfChanged(AWARDS_OUT, prevAwards, { source: AWARD_SOURCE, awards }, now)
    log(`${awards.length} awarded Uganda ICT contracts`)
  }

  // Regional East Africa feeds (Kenya PPIP + World Bank for Kenya, Rwanda, Tanzania)
  const eaConfig = [
    [
      'kenya',
      'Kenya Public Procurement Information Portal (tenders.go.ke) and World Bank procurement notices',
      [
        ['ppip', () => fetchKenyaPpip({ now, log })],
        ['wb', () => fetchWorldBank({ country: 'Kenya', countrySlug: 'kenya', now, log })],
      ],
    ],
    [
      'rwanda',
      'World Bank procurement notices for Rwanda',
      [['wb', () => fetchWorldBank({ country: 'Rwanda', countrySlug: 'rwanda', now, log })]],
    ],
    [
      'tanzania',
      'World Bank procurement notices for Tanzania',
      [['wb', () => fetchWorldBank({ country: 'Tanzania', countrySlug: 'tanzania', now, log })]],
    ],
  ]

  const countries = {}
  for (const [slug, sourceLabel, specs] of eaConfig) {
    const prevCountry = prevEa.countries?.[slug] ?? { updatedAt: null, tenders: [] }
    const res = await attemptSources(prevCountry.tenders, specs, now)
    const { updatedAt: prevCountryUpdated, ...prevCountryRest } = prevCountry
    const countryBody = { source: sourceLabel, sources: res.status, tenders: res.tenders }
    const countryUnchanged = Boolean(prevCountryUpdated) && JSON.stringify(prevCountryRest) === JSON.stringify(countryBody)
    countries[slug] = {
      updatedAt: countryUnchanged ? prevCountryUpdated : new Date(now).toISOString(),
      ...countryBody,
    }
    log(`${slug}: ${res.tenders.length} open ICT tenders (${JSON.stringify(res.status)})`)
  }

  writeIfChanged(EA_OUT, prevEa, { countries }, now)
}

main().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
