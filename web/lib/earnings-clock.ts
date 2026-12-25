// Koijen and Levy, BFI 2026-100, Table 7. Units are percentages.
// The intervals apply to the individual R² estimates.
export const fits = [
  { column: 1, rulebook: false, surprise: false, fit: 10.3, interval: '6–16%' },
  { column: 2, rulebook: false, surprise: true, fit: 14.1, interval: '9–20%' },
  { column: 3, rulebook: true, surprise: false, fit: 13.7, interval: '8–20%' },
  { column: 4, rulebook: true, surprise: true, fit: 17.1, interval: '12–24%' },
] as const

export function earningsPath(surpriseFirst: boolean) {
  const via = surpriseFirst ? fits[1] : fits[2]
  return [
    { from: fits[0], to: via, added: surpriseFirst ? 'earnings surprise' : 'rulebook' },
    { from: via, to: fits[3], added: surpriseFirst ? 'rulebook' : 'earnings surprise' },
  ]
}
