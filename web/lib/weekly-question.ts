import archive from '@/public/research/study-results.json'
import catalog from '@/public/research/replications.json'
import { weeklyChallenge } from './community-challenge'
import { notes } from './replication-notes'
import { paperFor } from './replication-citations'
import { sensitivity } from './replication-sensitivity'

const launch = '2026-12-28'
const weekMs = 7 * 86_400_000

// Reserve a UUIDv8 namespace for one member-started thread per Monday.
// Concurrent openings compete on the existing primary key, never on a title.
const prefix = '00000000-0000-8000-8000-0000'
export const weekHref = (week: string) => '/forum?week=' + week

export function weeklyQuestion(date: Date) {
  const item = weeklyChallenge(date)
  const { id, path, weekOf } = item
  const study = archive.studies[id as keyof typeof archive.studies]
  const paper = paperFor(id)!
  const frequency = catalog.find(row => row.name === id)!.frequency
  const { full, largest } = sensitivity(study.years, frequency === 'daily' ? 252 : 12)
  const chart = path + '?omit=' + largest.year + '#robustness'
  return {
    ...item, label: notes[id].label, steps: paper.steps, background: paper.paper, scope: paper.scope,
    thread: prefix + weekOf.replaceAll('-', ''), href: weekHref(weekOf),
    previous: weekOf > launch ? weekHref(new Date(Date.parse(weekOf) - weekMs).toISOString().slice(0, 10)) : null,
    chart, year: largest.year, baseline: full.score!.toFixed(3), omitted: largest.score!.toFixed(3),
    frequency, count: full.count, end: study.last,
  }
}

export type WeeklyQuestion = ReturnType<typeof weeklyQuestion>

export function questionForWeek(week: unknown, now: Date) {
  if (typeof week !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(week) || week < launch) return null
  const date = new Date(week)
  if (!(date <= now) || date.getUTCDay() !== 1 || date.toISOString().slice(0, 10) !== week) return null
  return weeklyQuestion(date)
}

export function questionForThread(id: string, now: Date) {
  if (!id.startsWith(prefix)) return null
  return questionForWeek(id.slice(prefix.length).replace(/^(\d{4})(\d\d)(\d\d)$/, '$1-$2-$3'), now)
}
