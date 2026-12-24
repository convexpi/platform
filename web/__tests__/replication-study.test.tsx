import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ReplicationStudy, { generateStaticParams } from '@/app/replications/[name]/page'
import { paperFor, citationFor } from '@/lib/replication-citations'
import { scoreYears, sensitivity } from '@/lib/replication-sensitivity'
import results from '@/public/research/replications.json'
import archive from '@/public/research/study-results.json'

describe('individual replication studies', () => {
  it('maps every catalog strategy to a paper, a notebook, and a fixed benchmark', () => {
    const names = results.map(r => r.name).sort()
    expect(generateStaticParams().map(p => p.name).sort()).toEqual(names)
    expect(Object.keys(archive.studies).sort()).toEqual(names)
    expect(Object.values(archive.studies).filter(s => s.matched)).toHaveLength(16)
    expect(paperFor('constructor')).toBeUndefined()
    for (const r of results) {
      const study = archive.studies[r.name as keyof typeof archive.studies]
      const paper = paperFor(r.name)!
      expect(paper.steps).toHaveLength(3)
      expect(r.code_sha256).toBe(archive.code_sha256)
      expect(r.calculated_at).toBe(archive.benchmark)
      expect(study.last).toBe(r.end)
      expect(study.matched).toBe(r.inputs.every(i => study.inputs.some(j => j.source === i.source && j.sha256 === i.sha256)))
      const notebook = readFileSync('public/research/notebooks/' + r.name + '.ipynb')
      expect(createHash('sha256').update(notebook).digest('hex')).toBe(study.notebook_sha256)
      const nb = JSON.parse(notebook.toString())
      expect(nb.metadata.convexpi.strategy).toBe(r.name)
      expect(nb.cells[0].source.join('')).toContain(citationFor(r).url)
      expect(nb.cells[0].source.join('')).toContain(paper.scope)
      const { full, trials } = sensitivity(study.years, r.frequency === 'daily' ? 252 : 12)
      expect(full.score).toBeCloseTo(study.sharpe, 10)
      if (study.matched) expect(study.sharpe.toFixed(3)).toBe(r.oos_sharpe.toFixed(3))
      for (const t of trials) {
        expect(t.count + t.observations).toBe(full.count)
        expect(Number.isFinite(t.score)).toBe(true)
      }
    }
  })

  it('pools weighted moments, handles flat returns and retains short years', () => {
    const years = [
      { year: 2000, count: 2, total: 3, squares: 5, compounded: 5 },
      { year: 2001, count: 1, total: 3, squares: 9, compounded: 3 },
    ]
    expect(scoreYears(years, 12).score).toBeCloseTo(2 * Math.sqrt(12))
    expect(scoreYears([{ ...years[0], total: 2, squares: 2 }], 12).score).toBeNull()
    expect(scoreYears([], 12).score).toBeNull()
  })

  it('replaces two incorrect archived article links', () => {
    const urls = new Map(results.map(r => [r.name, citationFor(r).url]))
    expect(urls.get('sloan_accruals')).toBe('https://www.jstor.org/stable/248290')
    expect(urls.get('pontiff_woodgate_issuance')).toBe('https://doi.org/10.1111/j.1540-6261.2008.01335.x')
  })

  it('allows a reader to omit any year and see the result in the downloadable table', async () => {
    render(await ReplicationStudy({ params: Promise.resolve({ name: 'fama_french_hml' }) }))
    const select = screen.getByRole('combobox', { name: 'Omit one year' })
    fireEvent.click(screen.getByRole('button', { name: 'Start the next January' }))
    expect(select).toHaveValue('1993')
    fireEvent.click(screen.getByRole('button', { name: /^Omit 2020,/ }))
    expect(select).toHaveValue('2020')
    const line = decodeURIComponent(screen.getByRole('link', { name: 'Annual CSV' }).getAttribute('href')!)
      .split('\r\n').find(r => r.startsWith('2020,'))!
    expect(screen.getByText('Without 2020').parentElement).toHaveTextContent(Number(line.split(',')[3]).toFixed(3))
    expect(screen.getByText('Input hashes match.')).toBeVisible()
  })

  it('keeps the live-price rerun separate from the archived result', async () => {
    render(await ReplicationStudy({ params: Promise.resolve({ name: 'moskowitz_ooi_pedersen_trend' }) }))
    expect(screen.getByText('Live inputs changed.')).toBeVisible()
    expect(screen.getByLabelText('Gross Sharpe comparison')).toHaveTextContent('0.395')
    expect(screen.getByLabelText('Gross Sharpe comparison')).toHaveTextContent('0.391')
    expect(screen.getByRole('link', { name: 'Download notebook' })).toHaveAttribute('download')
  })
})
