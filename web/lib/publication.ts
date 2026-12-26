import panel from '@/public/research/comparison.json'
import { cards, statistics, strategies, type Query, type Strategy } from './compare-returns'

export const horizons = [5, 10, 15, 20] as const
type Horizon = typeof horizons[number]
export type PublicationOptions = { years: Horizon; fixed: boolean }

export function publicationOptions(query: Query): PublicationOptions {
  return {
    years: horizons.find(n => String(n) === query.years) ?? 10,
    fixed: query.fixed === '1',
  }
}

export function publicationLink({ years, fixed }: PublicationOptions) {
  return '/research/publication?years=' + years + (fixed ? '&fixed=1' : '')
}

// A complete window requires every January through December in sequence.
// Only the adjacent complete years count. Never fill a missing month with zero.
export function completeWindow(months: string[], returns: number[], start: number, years: number) {
  const offset = months.indexOf(start + '-01')
  if (offset < 0) return null
  for (let i = 0; i < years * 12; i++) {
    const expected = (start + Math.floor(i / 12)) + '-' + String(i % 12 + 1).padStart(2, '0')
    if (months[offset + i] !== expected || !Number.isFinite(returns[offset + i])) return null
  }
  return returns.slice(offset, offset + years * 12)
}

function measure(id: Strategy, years: Horizon) {
  const year = cards.get(id)!.pub_year
  const returns = panel.returns[id]
  const before = completeWindow(panel.months, returns, year - years, years)
  const after = completeWindow(panel.months, returns, year + 1, years)
  if (!before || !after) return null
  const { a, b } = statistics(before, after)
  if (a === null || b === null) return null
  return { id, year, before: a, after: b, change: b - a }
}

const windows = strategies.map(id => ({
  id, year: cards.get(id)!.pub_year, results: horizons.map(years => measure(id, years)),
}))

export function publicationStudy({ years, fixed }: PublicationOptions) {
  const index = horizons.indexOf(years)
  const rows = windows.flatMap(({ results }) => {
    const row = results[index]
    return row && (!fixed || results.every(Boolean)) ? [row] : []
  }).sort((a, b) => a.change - b.change)
  const excluded = windows.filter(w => !rows.some(r => r.id === w.id))
    .map(({ id, year, results }) => ({ id, year, longest: horizons.filter((_, i) => results[i]).at(-1) }))
  const mid = Math.floor(rows.length / 2)
  const median = rows.length ? (rows[mid].change + rows[Math.floor((rows.length - 1) / 2)].change) / 2 : null
  return {
    rows, excluded, median,
    lower: rows.filter(r => r.change < 0).length,
    positive: rows.filter(r => r.after > 0).length,
    lowerPositive: rows.filter(r => r.change < 0 && r.after > 0).length,
  }
}

export function publicationCsv(options: PublicationOptions) {
  const { rows } = publicationStudy(options)
  const n = options.years
  return ['strategy,publication_year,before_start,before_end,after_start,after_end,before_sharpe,after_sharpe,change',
    ...rows.map(r => [r.id, r.year, r.year - n, r.year - 1, r.year + 1, r.year + n,
      r.before.toFixed(9), r.after.toFixed(9), r.change.toFixed(9)].join(',')),
  ].join('\n') + '\n'
}

// Keep the whole panel so an offline reader can audit exclusions and change horizons.
export function publicationInputs() {
  return [['strategy', 'publication_year', ...panel.months].join(','),
    ...windows.map(({ id, year }) => [id, year, ...panel.returns[id]].join(',')),
  ].join('\n') + '\n'
}
