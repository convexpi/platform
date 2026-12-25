export const windows = {
  paper: { label: 'Paper · skip one day', length: 20, gap: 1 },
  adjacent: { label: 'Remove the skip', length: 20, gap: 0 },
  symmetric: { label: 'Two full months', length: 21, gap: 0 },
}

export type WindowName = keyof typeof windows

// Count the intersection of formation days and holding days shifted back by lag.
// The independent Python version enumerates the pairs directly.
export function reversalWeights(name: WindowName) {
  const { length, gap } = windows[name]
  const start = length + gap + 1
  const total = length * 21
  const rows = Array.from({ length: 41 }, (_, i) => {
    const lag = i + 1
    const first = Math.max(1, start - lag)
    const last = Math.min(length, start + 20 - lag)
    const count = Math.max(0, last - first + 1)
    return { lag, first, last, count, weight: count / length, share: 100 * count / total }
  })
  return { start, length, total, rows }
}

export function weightsCsv(rows: ReturnType<typeof reversalWeights>['rows']) {
  return ['lag_days,pairs,coefficient_weight,share_percent',
    ...rows.map(r => [r.lag, r.count, r.weight.toFixed(6), r.share.toFixed(6)].join(',')),
  ].join('\n') + '\n'
}
