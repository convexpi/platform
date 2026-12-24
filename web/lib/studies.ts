import snapshot from '@/public/research/snapshot.json'

export type StudyId = keyof typeof snapshot
export const STUDIES = [
  {
    id: 'industry', title: 'Industry momentum', guide: 'momentum',
    question: 'Do winning industries keep leading?',
    method: 'Rank 12 industries by their trailing 12 months of returns, skipping the latest month. Buy the top three and short the bottom three in equal weights starting the next trading session.',
    limitation: 'This simplified industry sort cannot tell us whether industry exposure explains momentum in individual stocks. The initial months stay flat until the first signal.',
    paper: 'Moskowitz & Grinblatt (1999)', doi: '10.1111/0022-1082.00146',
    source: 'det_12_ind_port',
  },
  {
    id: 'momentum', title: 'Stock momentum', guide: 'momentum',
    question: 'Do recent winners beat recent losers?',
    method: 'Within each of two size groups, subtract the low prior-return portfolio from the high prior-return portfolio. Average the two spreads to reconstruct daily momentum.',
    limitation: 'This is a proxy. The paper sorts individual stocks into deciles and holds overlapping portfolios. The six portfolio averages here hide individual trades, turnover and shorting costs.',
    paper: 'Jegadeesh & Titman (1993)', doi: '10.1111/j.1540-6261.1993.tb04702.x',
    source: 'det_mom_factor_daily',
  },
  {
    id: 'value', title: 'Value', guide: 'value',
    question: 'How persistent is the value spread?',
    method: 'Within small and large stocks separately, subtract the low book-to-market return from the high book-to-market return. Average these spreads to reconstruct HML.',
    limitation: 'A long–short spread can improve because the short side loses money. Inspect both legs before attributing the result to the performance of cheap stocks.',
    paper: 'Fama & French (1993)', doi: '10.1016/0304-405X(93)90023-5',
    source: 'f-f_factors',
  },
  {
    id: 'size', title: 'Size', guide: 'size',
    question: 'When did smaller firms outperform?',
    method: 'Take the average return of three small-stock portfolios and subtract the average of three large-stock portfolios across the same book-to-market groups. This reconstructs SMB.',
    limitation: 'The split uses the year of Banz’s study. The portfolio construction follows the later French data series. The six portfolios alone cannot isolate microcap effects.',
    paper: 'Banz (1981)', doi: '10.1016/0304-405X(81)90018-0',
    source: 'f-f_factors',
  },
] as const satisfies ReadonlyArray<{
  id: StudyId; title: string; guide: string; question: string; method: string
  limitation: string; paper: string; doi: string; source: string
}>

// Each calendar row contains year, observation count, sum and sum of squares.
// Pool daily observations so a partial year receives its actual weight.
export function summarize(years: number[][]) {
  let days = 0, sum = 0, squares = 0
  for (const [, n, s, ss] of years) {
    days += n
    sum += s
    squares += ss
  }
  const variance = days > 1 ? (squares - sum * sum / days) / (days - 1) : 0
  return { days, sharpe: variance > 1e-20 ? Math.sqrt(252) * sum / days / Math.sqrt(variance) : null }
}

export function studyData(id: StudyId, costs: boolean) {
  const item = snapshot[id]
  const years = costs && 'net' in item ? item.net : item.years
  const complete = years.filter(([year]) => year > years[0][0] && year < years[years.length - 1][0])
  const rolling = complete.slice(9).map(([year], i) => ({
    year, value: summarize(complete.slice(i, i + 10)).sharpe,
  }))
  return { ...item, years, rolling }
}
