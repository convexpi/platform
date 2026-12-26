import { compareSp500, liveQualified, type Sp500Score } from './sp500-scoring'

export type Preferences = { saved: string[]; topics: string[] }
export type Story = {
  kind: 'Study' | 'Paper' | 'Project' | 'Notebook' | 'Article'
  title: string
  summary: string
  date: string
  href: string
  by: string
  topics: string[]
  followed?: boolean
  archived?: boolean
}
export type FactorLine = { name: string; href: string; returns: number[] }
export type Standings = { date: string; models: { id: string; name: string; score: number; days: number }[] }
export type Score = Sp500Score & { model_id: string; last_date: string }

export function forecastBoard(models: { id: string; name: string }[], scores: Score[]): Standings | null {
  const names = new Map(models.map(m => [m.id, m.name]))
  const active = scores.filter(s => names.has(s.model_id) && s.last_date)
  const date = active.map(s => s.last_date).sort().at(-1)
  if (!date) return null
  // Do not backfill an empty session with an older leader or a backtested score.
  const leaders = active.filter(s => s.last_date === date && liveQualified(s) && Number.isFinite(s.live_sharpe))
    .map(s => ({ s, name: names.get(s.model_id)! })).sort(compareSp500).slice(0, 3)
    .map(({ name, s }) => ({ id: s.model_id, name, score: s.live_sharpe!, days: s.live_days! }))
  return leaders.length ? { date, models: leaders } : null
}

export const tabs = ['Latest', 'Following', 'Studies', 'Papers', 'Projects', 'Saved'] as const
export type Tab = typeof tabs[number]

export function filterFeed(items: Story[], tab: Tab, query: string, saved: string[], topics: string[]) {
  const terms = query.toLowerCase().trim().split(/\s+/)
  const byHref = new Map(items.map(item => [item.href, item]))
  const source = tab === 'Saved' ? saved.flatMap(href => byHref.get(href) ?? []) : items.filter(item => !item.archived)
  return source.filter(item => {
    if (tab === 'Following' && !item.followed && !item.topics.some(t => topics.includes(t))) return false
    if (tab === 'Studies' && item.kind !== 'Study' && item.kind !== 'Notebook') return false
    if (tab === 'Projects' && item.kind !== 'Project') return false
    if (tab === 'Papers' && item.kind !== 'Paper') return false
    const text = [item.title, item.summary, item.kind, item.by, ...item.topics].join(' ').toLowerCase()
    return terms.every(term => text.includes(term))
  })
}

export function cumulative(values: number[]) {
  let wealth = 1
  return [0, ...values.map(r => {
    wealth *= 1 + r
    return wealth - 1
  })]
}

export function deskDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}
