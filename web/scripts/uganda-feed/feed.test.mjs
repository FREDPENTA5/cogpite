// Run with: node --test web/scripts/uganda-feed
// Fixtures are trimmed copies of real records from each source.
import test from 'node:test'
import assert from 'node:assert/strict'
import { tagsFor } from './ict.mjs'
import { egpToTender, wbToTender, ppdaToTender, ppipToTender, fetchWithRetry } from './sources.mjs'
import { buildAwards } from './awards.mjs'

const NOW = Date.parse('2026-12-08T04:00:00Z')

test('ICT classifier keeps ICT work and drops look-alikes', () => {
  assert.ok(tagsFor({ title: 'Supply of 40 laptop computers' }).includes('hardware'))
  assert.ok(tagsFor({ title: 'Provision of an enterprise Vulnerability Management and Penetration Testing Service' }).includes('cybersecurity'))
  assert.ok(tagsFor({ title: 'Design of a web portal', buyer: 'National Information Technology Authority Uganda' }).includes('nita-u'))
  assert.deepEqual(tagsFor({ title: 'Wall & Desktop Calendars and Diaries for MUBS 2026' }), [])
  assert.deepEqual(tagsFor({ title: 'Rehabilitation of the road network in Gulu' }), [])
  assert.deepEqual(tagsFor({ title: 'Upgrade of the water distribution network' }), [])
  assert.deepEqual(tagsFor({ title: 'Supply of building materials and hardware' }), [])
  assert.deepEqual(tagsFor({ title: 'Supply of toner and staple finishers for a printer' }), [])
  assert.ok(tagsFor({ title: 'Supply of computers, toner and cartridges' }).includes('hardware'))
  assert.deepEqual(tagsFor({ title: 'Environmental and Social Impact Assessments for 47 Biogas Plants' }), [])
  assert.deepEqual(tagsFor({ title: 'PUBLICATION OF BID NOTICE FOR DATABASE ACTIVITY MONITORING SOLUTION' }), [])
  assert.deepEqual(tagsFor({ title: 'Printer cartridges - Admin' }), [])
  assert.deepEqual(tagsFor({ title: 'Supply and Delivery of Motor Vehicles (Double Cabin Pick Ups)' }), [])
  assert.ok(tagsFor({ title: 'Support and Maintenance of UPS Systems for the Data Centre' }).includes('ict'))
  assert.deepEqual(tagsFor({ title: 'Provision of service and maintenance of a baggage scanner' }), [])
  assert.ok(!tagsFor({ title: 'Supply of firewall licences', category: 'Non Consultancy Services' }).includes('ict-consultancy'))
  assert.ok(tagsFor({ title: 'Independent audit of the enterprise ICT governance', category: 'Consultancy Services' }).includes('ict-consultancy'))
  assert.ok(tagsFor({ title: 'SUPPLY AND INSTALLATION OF LICENSE RENEWAL FOR THE CHECKPOINT UNIFIED THREAT MANAGEMENT' }).includes('cybersecurity'))
  assert.ok(tagsFor({ title: 'Data Warehouse & Analytics Implementation — Phase 1' }).includes('software-development'))
  assert.ok(tagsFor({ title: 'Upgrade of PBX System and Supply of Telephone Sets' }).includes('networking'))
  assert.ok(tagsFor({ title: 'Hybrid Cloud-Based Workforce Time & Attendance System' }).includes('software-development'))
  assert.deepEqual(tagsFor({ title: 'PROPOSED CONSTRUCTION OF TUITION/COMPUTER LAB BLOCK FOR ST. PATRICKS' }), [])
  assert.ok(!tagsFor({ title: 'Design of a web portal', buyer: 'NITA-U Kampala', country: 'kenya' }).includes('nita-u'))
  assert.ok(!tagsFor({ title: 'Design of a web portal', buyer: 'NITA-U Kampala', country: 'kenya' }).includes('kampala'))
})

const egpRow = {
  id: 'ID: 213576',
  procurement_ref: 'MEMD/CONS/2026-2027/00030',
  procurement_name: 'Ministry of Energy &amp; Mineral Development',
  subject_procurement: 'Supply and installation of an ICT network &amp; Wi-Fi for the head office',
  submission_deadline: '2027-01-06',
  created_at: '2026-12-06T17:00:40.000000Z',
  proc_types: { title: 'Supplies' },
  procuring_entity: '<a href="https://egpuganda.go.ug/index/432704976_egp">x</a>',
  action_links: '<a href="https://egpuganda.go.ug/index/432704976_egp" class="dropdown-item">View details</a>',
}

test('e-GP row becomes an open tender', () => {
  const t = egpToTender(egpRow, NOW)
  assert.equal(t.id, 'egp:213576')
  assert.equal(t.title, 'Supply and installation of an ICT network & Wi-Fi for the head office')
  assert.equal(t.buyer, 'Ministry of Energy & Mineral Development')
  assert.equal(t.deadline, '2027-01-06T20:59:59.000Z') // 23:59:59 in Kampala
  assert.equal(t.url, 'https://egpuganda.go.ug/index/432704976_egp')
  assert.equal(t.source, 'egp')
  assert.ok(t.tags.includes('ict') && t.tags.includes('networking'))
})

test('e-GP rows that are closed or not ICT are dropped', () => {
  assert.equal(egpToTender({ ...egpRow, submission_deadline: '2026-12-01' }, NOW), null)
  assert.equal(egpToTender({ ...egpRow, subject_procurement: 'General Stationery' }, NOW), null)
  assert.equal(egpToTender({ ...egpRow, submission_deadline: 'soon' }, NOW), null)
})

const wb = { id: 'OP00485881', notice_type: 'Invitation for Bids', notice_status: 'Published', noticedate: '30-Nov-2026', submission_date: '2026-11-30T00:00:00Z', submission_deadline_date: '2026-12-29T00:00:00Z', submission_deadline_time: '14:00', project_name: 'Uganda Digital Acceleration Project', bid_description: 'Supply and delivery of 250 desktop computers and 250 UPS', procurement_group: 'GO', procurement_method_name: 'Open Competitive', contact_organization: 'National Information Technology Authority' }

test('World Bank notice becomes an open tender with donor tags', () => {
  const t = wbToTender(wb, NOW)
  assert.equal(t.id, 'wb:OP00485881')
  assert.equal(t.deadline, '2026-12-29T11:00:00.000Z') // 14:00 Kampala
  assert.equal(t.category, 'Goods')
  assert.equal(t.url, 'https://projects.worldbank.org/en/projects-operations/procurement-detail/OP00485881')
  for (const tag of ['ict', 'hardware', 'world-bank', 'donor-funded']) assert.ok(t.tags.includes(tag), tag)
})

test('World Bank notices that are awards, closed, unpublished or far in the future are dropped', () => {
  assert.equal(wbToTender({ ...wb, notice_type: 'Contract Award' }, NOW), null)
  assert.equal(wbToTender({ ...wb, notice_type: 'General Procurement Notice' }, NOW), null)
  assert.equal(wbToTender({ ...wb, submission_deadline_date: '2026-11-01T00:00:00Z' }, NOW), null)
  assert.equal(wbToTender({ ...wb, submission_deadline_date: '2028-11-24T00:00:00Z' }, NOW), null)
  assert.equal(wbToTender({ ...wb, notice_status: 'Cancelled' }, NOW), null)
})

test('PPDA releases: finished tenders are not open, open ones are', () => {
  const rel = { ocid: 'ocds-1', date: '2026-12-01T00:00:00Z', buyer: { name: 'KCCA' }, tender: { title: 'Procurement of network equipment', status: 'active', tenderPeriod: { endDate: '2026-12-30T00:00:00Z' } } }
  assert.equal(ppdaToTender(rel, NOW).id, 'ppda:ocds-1')
  assert.equal(ppdaToTender({ ...rel, tender: { ...rel.tender, status: 'complete' } }, NOW), null)
})

test('awards are grouped per process, titled from the contract, and filtered', () => {
  const releases = [
    { ocid: 'a1', buyer: { name: 'Uganda Revenue Authority' }, tender: { title: 'Vulnerability Management and Penetration Testing Service', procurementMethod: 'open' } },
    { ocid: 'a1', awards: [{ id: '1', date: '2026-10-01T13:26:44+00:00', value: { amount: 967988317, currency: 'UGX' }, suppliers: [{ name: 'ELAAB LIMITED' }] }] },
    { ocid: 'a1', awards: [{ id: '1', date: '2026-10-01T13:26:44+00:00', value: { amount: 967988317, currency: 'UGX' }, suppliers: [{ name: 'ELAAB LIMITED' }] }], contracts: [{ id: 'c1', awardID: '1', title: 'Penetration testing contract' }] },
    { ocid: 'a2', buyer: { name: 'MUBS' }, awards: [{ id: '2', date: '2026-10-23T13:20:49+00:00', title: 'Wall & Desktop Calendars and Diaries', value: { amount: 5000000, currency: 'UGX' }, suppliers: [{ name: 'Ttb investments ltd' }] }] },
    { ocid: 'a3', buyer: { name: 'Pakwach DLG' }, awards: [{ id: '3', date: '2025-01-01T00:00:00+00:00', title: 'Supply of 4 laptop computers', value: { amount: 14000000, currency: 'UGX' }, suppliers: [{ name: 'St Marys Computers' }] }] },
    { ocid: 'a4', buyer: { name: 'Pakwach DLG' }, awards: [{ id: '4', date: '2026-10-28T14:06:09+00:00', title: 'Supply of 4 laptop computers', value: { amount: 0, currency: 'UGX' }, suppliers: [{ name: 'St Marys Computers' }] }] },
  ]
  const out = buildAwards(releases, NOW)
  assert.equal(out.length, 1)
  assert.equal(out[0].id, 'a1/1')
  assert.equal(out[0].title, 'Penetration testing contract')
  assert.deepEqual(out[0].suppliers, ['Elaab Limited'])
  assert.equal(buildAwards([{ ocid: 'z', buyer: { name: 'X' }, awards: [{ id: '1', date: '2026-11-01T00:00:00Z', title: 'Supply of laptops', value: { amount: 1000, currency: 'UGX' }, suppliers: [{ name: 'M/s Limsue Global Investments Ltd' }] }] }], NOW)[0].suppliers[0], 'Limsue Global Investments Ltd')
  assert.equal(out[0].amount, 967988317)
  assert.equal(out[0].buyer, 'Uganda Revenue Authority')
})

const ppipRow = {
  id: 315999,
  title: 'SUPPLY, DELIVERY, INSTALLATION AND TESTING OF ICT EQUIPMENT',
  close_at: '2026-12-20 10:00:00',
  published_at: '2026-12-01 08:00:00',
  terminated: 0,
  pe: { name: 'Kenya Power & Lighting Company' },
  procurement_method: { title: 'Open Tender' },
  procurement_category: { title: 'Goods' },
}

test('Kenya PPIP row becomes an open tender and filters non-ICT/expired/terminated', () => {
  const t = ppipToTender(ppipRow, NOW)
  assert.equal(t.id, 'ppip:315999')
  assert.equal(t.source, 'ppip')
  assert.equal(t.deadline, '2026-12-20T07:00:00.000Z')
  assert.equal(t.url, 'https://tenders.go.ke/tenders/315999')
  assert.ok(t.tags.includes('ict') && t.tags.includes('hardware'))

  assert.equal(ppipToTender({ ...ppipRow, terminated: 1 }, NOW), null)
  assert.equal(ppipToTender({ ...ppipRow, close_at: '2026-12-01 10:00:00' }, NOW), null)
  assert.equal(ppipToTender({ ...ppipRow, title: 'PROPOSED CONSTRUCTION OF TUITION/COMPUTER LAB BLOCK' }, NOW), null)
})

test('fetchWithRetry retries transient 503 and succeeds', async () => {
  let calls = 0
  const res = await fetchWithRetry(
    'https://example.test/api',
    {},
    {
      retries: 2,
      baseDelayMs: 1,
      fetchImpl: async () => {
        calls++
        if (calls === 1) return new Response('busy', { status: 503 })
        return new Response('ok', { status: 200 })
      },
    },
  )
  assert.equal(calls, 2)
  assert.equal(res.status, 200)
})

test('water project hookups are not ICT', () => {
  assert.deepEqual(tagsFor({ title: 'Pipeline extension, civil works and last mile connectivity for Kasgunga water supply project' }), [])
})
