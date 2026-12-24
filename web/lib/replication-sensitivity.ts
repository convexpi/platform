export type Year = { year: number; count: number; total: number; squares: number; compounded: number }

// Pool the original return moments. Annual compound returns are for display only.
export function scoreYears(years: Year[], periods: number) {
  const count = years.reduce((n, v) => n + v.count, 0)
  const sum = years.reduce((s, v) => s + v.total, 0)
  const squares = years.reduce((s, v) => s + v.squares, 0)
  const variance = count > 1 ? (squares - sum * sum / count) / (count - 1) : 0
  const score = variance > 1e-20 ? Math.sqrt(periods) * sum / count / Math.sqrt(variance) : null
  return { count, score }
}

export function sensitivity(years: Year[], periods: number) {
  const full = scoreYears(years, periods)
  const trials = years.map((r, i) => ({
    ...r, ...scoreYears(years.filter((_, j) => i !== j), periods),
    observations: r.count,
  }))
  const scores = trials.flatMap(t => t.score == null ? [] : [t.score])
  const low = Math.min(...scores)
  const high = Math.max(...scores)
  const largest = trials.reduce((best, row) => {
    if (row.score == null || full.score == null) return best
    return best.score == null || Math.abs(row.score - full.score) > Math.abs(best.score - full.score) ? row : best
  })
  return { full, trials, largest, low, high }
}
