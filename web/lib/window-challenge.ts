import archive from '@/public/research/study-results.json'
import catalog from '@/public/research/replications.json'
import { scoreYears } from './replication-sensitivity'
import { notes } from './replication-notes'

export function windowChallenge(id: string) {
  const metadata = catalog.find(row => row.name === id)
  if (!metadata || !Object.hasOwn(archive.studies, id)) return null
  const run = archive.studies[id as keyof typeof archive.studies]
  const periods = metadata.frequency === 'daily' ? 252 : 12
  const years = run.years
  const first = years[0]
  const last = years[years.length - 1]
  const full = scoreYears(years, periods)
  if (full.score === null) return null
  const baseline = full.score
  function check(omit: number[]) {
    const { count, score } = scoreYears(years.filter(y => !omit.includes(y.year)), periods)
    if (score === null) throw new Error('Missing reference sample for ' + id)
    return { count, score, delta: score - baseline }
  }
  const dropFirst = check([first.year])
  const dropLast = check([last.year])
  const dropBoth = check([first.year, last.year])
  const winner = Math.abs(dropFirst.delta) > Math.abs(dropLast.delta) ? first.year : last.year
  const label = notes[id].label
  const evidence = [
    'ConvexPi window check · ' + label + ' · Saved returns from ' + run.first + ' through ' + run.last + '.',
    'Gross Sharpe = mean return / sample standard deviation × √' + periods + '.',
    'Full sample (' + full.count + ' returns) ' + baseline.toFixed(3) + '.',
    'Excluding ' + first.year + ' (' + dropFirst.count + ') ' + dropFirst.score.toFixed(3) + '.',
    'Excluding ' + last.year + ' (' + dropLast.count + ') ' + dropLast.score.toFixed(3) + '.',
    'Excluding both (' + dropBoth.count + ') ' + dropBoth.score.toFixed(3) + '.',
    'Repeat the comparison at https://www.convexpi.ai/challenge?study=' + id,
  ].join('\n')
  return {
    id, label, start:run.first, end:run.last, frequency: metadata.frequency, periods, baseline,
    count: full.count, first: first.year, last: last.year, dropFirst, dropLast, dropBoth,
    winner, evidence,
  }
}
export type WindowChallenge = NonNullable<ReturnType<typeof windowChallenge>>
