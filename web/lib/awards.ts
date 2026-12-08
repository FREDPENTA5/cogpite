import data from '@/data/uganda-awards.json'
import { type Award } from '@/lib/awards-shared'

export * from '@/lib/awards-shared'

// Recently awarded ICT contracts in Uganda, built daily by the "Uganda
// tenders" GitHub Action from PPDA's open contracting data (ODC-By). Each
// record is one award: who won, from which buyer, for how much.

type Feed = { updatedAt: string | null; source: string; awards: Award[] }
const feed = data as Feed

export const awardsUpdatedAt = feed.updatedAt
export const awardsSource = feed.source

// Like the tender landing pages, the awards page goes into search results
// only once there is enough real data on it.
export const MIN_AWARDS = 10

export const allAwards = (): Award[] => [...feed.awards].sort((a, b) => b.date.localeCompare(a.date) || b.amount - a.amount)
export const awardsIndexable = () => feed.awards.length >= MIN_AWARDS
