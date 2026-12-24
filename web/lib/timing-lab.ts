// Keep this exercise pinned even when the general-purpose study gets a new data release.
export const PANEL = '/data/ff_12industry_daily.csv'
export const HASH = '61ed6331de237d291fb007e35b8d936dcb84b85fca67f44b35e7b63eaef3c905'

type Book = { signal: string; weights: number[] }
type Trade = { signal: string; shorts: string; value: number }
export type Session = { date: string; monthly: Trade; session: Trade; changed: boolean; different: boolean }

function sharpe(values: number[]) {
  const mean = values.reduce((sum, x) => sum + x, 0) / values.length
  const variance = values.reduce((sum, x) => sum + (x - mean) ** 2, 0) / (values.length - 1)
  return Math.sqrt(252) * mean / Math.sqrt(variance)
}

function trade(book: Book, returns: number[], names: string[]): Trade {
  return {
    signal: book.signal,
    shorts: names.filter((_, i) => book.weights[i] < 0).join(', '),
    value: book.weights.reduce((sum, w, i) => sum + w * returns[i], 0),
  }
}

export function compareTiming(csv: string) {
  const [header, ...lines] = csv.trim().split(/\r?\n/)
  const names = header.split(',').slice(1)
  const history: number[][] = []
  const books: Book[] = []
  const days: Session[] = []
  let month = ''
  let growth: number[] = []
  for (const line of lines) {
    const [stamp, ...cells] = line.split(',')
    const date = stamp.slice(0, 4) + '-' + stamp.slice(4, 6) + '-' + stamp.slice(6)
    const returns = cells.map(x => Number(x) / 100)
    if (month !== date.slice(0, 7)) {
      if (growth.length) history.push(growth)
      month = date.slice(0, 7)
      growth = names.map(() => 1)
      // The signal dated this month-end skips this month's entire return.
      if (history.length >= 11) {
        const previous = history.slice(-11)
        const ranked = names.map((_, i) => ({
          i, score: previous.reduce((product, m) => product * m[i], 1),
        })).sort((a, b) => a.score - b.score)
        const weights = names.map((): number => 0)
        ranked.slice(0, 3).forEach(({ i }) => { weights[i] = -1 / 3 })
        ranked.slice(-3).forEach(({ i }) => { weights[i] = 1 / 3 })
        const end = new Date(Date.UTC(Number(stamp.slice(0, 4)), Number(stamp.slice(4, 6)), 0))
        books.push({ signal: end.toISOString().slice(0, 10), weights })
      }
    }
    returns.forEach((r, i) => { growth[i] *= 1 + r })
    if (date < '1999-01-01') continue
    // A calendar-month shift only catches up on the last calendar day itself.
    const b = books[books.length - 2]
    const a = date === books[books.length - 1].signal ? b : books[books.length - 3]
    const monthly = trade(a, returns, names)
    const session = trade(b, returns, names)
    days.push({
      date, monthly, session,
      changed: a.weights.some((w, i) => w !== b.weights[i]),
      different: Math.abs(monthly.value - session.value) > 1e-8 + 1e-5 * Math.abs(session.value),
    })
  }
  return {
    days,
    monthly: sharpe(days.map(d => d.monthly.value)),
    session: sharpe(days.map(d => d.session.value)),
    changed: days.filter(d => d.changed).length,
    different: days.filter(d => d.different).length,
  }
}

export type Comparison = ReturnType<typeof compareTiming>

export async function runComparison() {
  const response = await fetch(PANEL, { signal: AbortSignal.timeout(20000) })
  if (!response.ok) throw new Error('The industry file could not be downloaded.')
  const buffer = await response.arrayBuffer()
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(buffer)))
  if (Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('') !== HASH) {
    throw new Error('The data file has changed. This exercise requires the April 2026 release.')
  }
  return compareTiming(new TextDecoder().decode(buffer))
}

export function dailyCsv(result: Comparison) {
  return ['date,monthly_signal,session_signal,monthly_return,session_return,different_holdings,different_returns',
    ...result.days.map(d => [d.date, d.monthly.signal, d.session.signal, d.monthly.value,
      d.session.value, Number(d.changed), Number(d.different)].join(','))].join('\n')
}
