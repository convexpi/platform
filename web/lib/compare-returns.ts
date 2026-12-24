import panel from '@/public/research/comparison.json'
import snapshot from '@/public/research/replications.json'
import { industry, notes, stock } from './replication-notes'

export type Strategy = keyof typeof panel.returns
export type Pair = { a: Strategy; b: Strategy; start: number; end: number }
export type Query = Record<string, string | string[] | undefined>
export const strategies = (Object.keys(panel.returns) as Strategy[]).sort((a, b) =>
  notes[a].label.localeCompare(notes[b].label, 'en'))
export const lastMonth = panel.months.at(-1)!
export const firstYear = Number(panel.months[0].slice(0, 4))
export const lastYear = Number(lastMonth.slice(0, 4))
export const cards = new Map(snapshot.map(row => [row.name, row]))
export const stamp = panel.calculated_at.slice(0, 10)
export const minYearGap = 4 // leave at least a year of rolling estimates after warmup

function isStrategy(id: unknown): id is Strategy {
  return typeof id === 'string' && Object.hasOwn(panel.returns, id)
}

export function defaultStart(a: Strategy, b: Strategy) {
  return Math.max(firstYear, cards.get(a)!.pub_year, cards.get(b)!.pub_year)
}

export function selection(q: Query): Pair {
  const a = isStrategy(q.a) ? q.a : stock
  const b = isStrategy(q.b) && q.b !== a ? q.b : a === industry ? stock : industry
  const from = typeof q.start === 'string' ? Number(q.start) : NaN
  const to = typeof q.end === 'string' ? Number(q.end) : NaN
  const start = Number.isInteger(from) && from >= firstYear && from <= lastYear - minYearGap
    ? from : defaultStart(a, b)
  const end = Number.isInteger(to) && to >= start + minYearGap && to <= lastYear ? to : lastYear
  return { a, b, start, end }
}

function moments(values: number[]) {
  const mean = values.reduce((s, x) => s + x, 0) / values.length
  const centered = values.map(x => x - mean)
  const sumSq = centered.reduce((s, x) => s + x * x, 0)
  const sharpe = sumSq > 1e-20 ? Math.sqrt(12) * mean / Math.sqrt(sumSq / (values.length - 1)) : null
  return { centered, sumSq, sharpe }
}

export function statistics(x: number[], y: number[]) {
  const a = moments(x)
  const b = moments(y)
  const correlation = a.sharpe === null || b.sharpe === null ? null :
    a.centered.reduce((s, v, i) => s + v * b.centered[i], 0) / Math.sqrt(a.sumSq * b.sumSq)
  const opposite = x.filter((v, i) => v * y[i] < 0).length
  return { a: a.sharpe, b: b.sharpe, correlation, opposite }
}

export function compare({ a, b, start, end }: Pair) {
  const offset = (start - firstYear) * 12
  const stop = (end - firstYear + 1) * 12
  const months = panel.months.slice(offset, stop)
  const x = panel.returns[a].slice(offset, stop)
  const y = panel.returns[b].slice(offset, stop)
  const rows = months.map((month, i) => ({ month, x: x[i], y: y[i] }))
  const rolling = months.slice(35).map((month, i) => ({
    month, a: moments(x.slice(i, i + 36)).sharpe, b: moments(y.slice(i, i + 36)).sharpe,
  }))
  const csv = [`month,${a},${b}`, ...rows.map(r => [r.month, r.x, r.y].join(','))].join('\r\n') + '\r\n'
  return { rows, rolling, csv, ...statistics(x, y) }
}
