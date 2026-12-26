import type { Story, Standings } from './research-desk'

// Only feed membership and the order of the public top three are needed.
// Date-only editorial releases and multiple same-day posts work identically.
type Snapshot = {
  links: string[]
  standings: { date: string; ids: string[] } | null
}
export type Visit = { seen_at: string; latest: Snapshot; baseline: Snapshot }
export type DeskVisit = Visit & { previousAt: string | null }

function isSnapshot(value: unknown): value is Snapshot {
  if (!value || typeof value !== 'object') return false
  const { links, standings } = value as Snapshot
  if (!Array.isArray(links) || !links.every(link => typeof link === 'string')) return false
  return standings === null || (!!standings && typeof standings.date === 'string'
    && Array.isArray(standings.ids) && standings.ids.every(id => typeof id === 'string'))
}

export function prepareVisit(prior: Visit | null, items: Story[], board: Standings | null, now: string): DeskVisit {
  const latest: Snapshot = {
    links: items.filter(item => !item.archived).map(item => item.href),
    standings: board ? { date: board.date, ids: board.models.map(m => m.id) } : null,
  }
  // Opening a paper and coming back, or refreshing the desk, should keep
  // the same comparison until 30 minutes away or an explicit dismissal.
  const resumed = prior && Date.parse(now) - Date.parse(prior.seen_at) < 30 * 60_000
  const previous = resumed ? prior.baseline : prior?.latest
  return {
    seen_at: now, latest, baseline: isSnapshot(previous) ? previous : latest,
    previousAt: prior?.seen_at ?? null,
  }
}

export function newResearch(items: Story[], visit: DeskVisit, topics: string[]) {
  const known = new Set(visit.baseline.links)
  const added = items.filter(item => !item.archived && !known.has(item.href))
  const followed = added.filter(item => item.followed)
  const matches = added.filter(item => item.topics.some(t => topics.includes(t)))
  return { added, followed, matches }
}

export function standingsUpdate(visit: DeskVisit, board: Standings | null) {
  const prior = visit.baseline.standings
  if (!board?.models.length || !prior || board.date < prior.date) return null
  const { models } = board
  const changed = models.some((model, i) => prior.ids[i] !== model.id) || models.length !== prior.ids.length
  if (!changed && board.date === prior.date) return null
  for (const [i, model] of models.entries()) {
    const before = prior.ids.indexOf(model.id)
    if (before > i) return model.name + ' rose from #' + (before + 1) + ' to #' + (i + 1)
    if (before === -1) return model.name + ' entered at #' + (i + 1)
  }
  if (changed) return 'The qualifying field changed'
  return models[0].name + ' still leads'
}
