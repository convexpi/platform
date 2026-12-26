import archive from '@/public/research/study-results.json'
import { NotebookCheck } from './notebook-check'

export function BaselineCheck({ study }: { study: string }) {
  if (!Object.hasOwn(archive.studies, study)) return null
  const run = archive.studies[study as keyof typeof archive.studies]
  return <NotebookCheck key={study} study={study} reference={{
    first: run.first, last: run.last, sharpe: run.sharpe,
    observations: run.years.reduce((n, year) => n + year.count, 0),
  }}/>
}
