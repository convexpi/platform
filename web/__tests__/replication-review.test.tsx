import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen } from '@testing-library/react'
import { ReviewSummary } from '@/components/forum/review-counts'
import { compareRun, isOutcome } from '@/lib/replication-review'
import { studyNames } from '@/lib/replication-citations'
import archive from '@/public/research/study-results.json'

const reference = { observations: 299, sharpe: 0.6905723501463159, first: '2002-01-31', last: '2026-11-30' }

describe('replication review', () => {
  it('checks the same count and precision as the saved notebooks', () => {
    for (const id of studyNames) {
      const file = join(process.cwd(), 'public', 'research', 'notebooks', id + '.ipynb')
      const notebook = JSON.parse(readFileSync(file, 'utf8'))
      const code = notebook.cells.map((cell: { source: string[] | string }) =>
        Array.isArray(cell.source) ? cell.source.join('') : cell.source).join('\n')
      const run = archive.studies[id as keyof typeof archive.studies]
      const observations = run.years.reduce((n, year) => n + year.count, 0)
      expect(code).toContain('len(rows) == ' + observations)
      expect(code).toContain('score(rows) - ' + run.sharpe)
      expect(compareRun({ ...run, observations }, String(observations), run.sharpe.toFixed(3))).toContain('match the notebook')
    }
  })
  it('distinguishes missing values and invalid inputs from an actual difference', () => {
    expect(compareRun(reference,'','0')).toBeNull()
    expect(compareRun(reference,'299.1','0.691')).toContain('whole observation')
    expect(compareRun(reference,'299','Infinity')).toContain('numeric')
    expect(compareRun(reference,'299','-0.691')).toContain('Sharpe differs')
    expect(compareRun(reference,'298','0.691')).toContain('count differs')
    expect(compareRun(reference,'299','0.69058')).toContain('match the notebook')
  })
  it('shows conflicting checks together and does not count replies as reviews', () => {
    const { rerender } = render(<ReviewSummary counts={{ matched:0, different:0, blocked:0 }}/>)
    expect(screen.getByText('Awaiting a first review')).toBeVisible()
    rerender(<ReviewSummary counts={{ matched:2, different:1, blocked:3 }}/>)
    for (const text of ['2 matched','1 differed','3 couldn’t finish']) expect(screen.getByText(text)).toBeVisible()
    expect(isOutcome('constructor')).toBe(false)
    expect(isOutcome('blocked')).toBe(true)
  })
})
