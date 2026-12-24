import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AttemptStudy } from '@/app/research/attempt-study'
import { StudyExplorer } from '@/app/research/study-explorer'
import { FACTORS } from '@/lib/research-data'
import { QUESTIONS } from '@/lib/research-questions'
import { STUDIES, studyData, summarize } from '@/lib/studies'

describe('research library', () => {
  it('uses the selected prefix of each portfolio set and updates the Python example', () => {
    const { container } = render(<AttemptStudy />)
    const results = container.querySelector('[aria-live=polite]')!
    expect(results).toHaveTextContent('Fresh draws0.934Small changes0.087Identical0.000')
    expect(results).toHaveTextContent('5 attempts is 0.975')
    expect(container.querySelector('code')).toHaveTextContent('max(s[:5])')
    fireEvent.change(screen.getByRole('slider', { name: /Attempts per set/ }), { target: { value: '1' } })
    expect(results).toHaveTextContent('Fresh draws0.000Small changes0.000Identical0.000')
    expect(results).toHaveTextContent('one attempt is 0.000')
    expect(container.querySelector('code')).toHaveTextContent('max(s[:1])')
  })

  it('pools daily observations across years and handles zero volatility', () => {
    // 1, 2, 3 have sample standard deviation 1
    expect(summarize([[2000, 1, 1, 1], [2001, 2, 5, 13]]).sharpe).toBeCloseTo(2 * Math.sqrt(252))
    expect(summarize([[2000, 3, 3, 3]]).sharpe).toBeNull()
    expect(summarize([]).sharpe).toBeNull()
  })

  it.each(STUDIES)('matches $id source files and skips partial years in rolling windows', ({ id }) => {
    const data = studyData(id, false)
    expect(data.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(data.checked >= data.last).toBe(true)
    expect(Object.keys(data.files)).toContain('research/' + id + '.py')
    for (const [path, hash] of Object.entries(data.files)) {
      const raw = readFileSync(join(process.cwd(), 'public', path))
      expect(createHash('sha256').update(raw).digest('hex')).toBe(hash)
    }
    expect(data.rolling[0].year).toBe(Number(data.first.slice(0, 4)) + 10)
    expect(data.rolling.at(-1)?.year).toBe(2025)
    expect(data.rolling.every(p => p.value !== null && Number.isFinite(p.value))).toBe(true)
  })

  it('passes the selected split and industry costs to Python and the CSV', () => {
    const { container } = render(<StudyExplorer />)
    const summary = container.querySelector('[aria-live=polite]')
    const data = studyData('industry', false)
    expect(screen.getByText(/Historical sample through/)).toHaveTextContent(data.last)
    expect(screen.getByText(/original download date/)).toHaveTextContent(data.checked)
    expect(summary).toHaveTextContent('0.37')
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '1' } })
    fireEvent.click(screen.getByRole('checkbox'))
    expect(summary).toHaveTextContent('0.23')
    const python = screen.getByRole('link', { name: /Run this setup/ })
    expect(python.getAttribute('href')).toBe('/playground?example=industry&split=2000&bps=10')
    const csv = screen.getByRole('link', { name: 'CSV' })
    expect(decodeURIComponent(csv.getAttribute('href')!)).toContain('industry,2000,10,2025,')
    expect(decodeURIComponent(csv.getAttribute('href')!)).toContain(',' + data.last + ',' + data.checked)
    fireEvent.click(screen.getByRole('button', { name: 'Value' }))
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.getByRole('link', { name: /Run this setup/ }).getAttribute('href'))
      .toBe('/playground?example=value&split=1993&bps=0')
  })

  it('links each guide to three distinct records in the bundled anomaly data', () => {
    const { anomalies } = JSON.parse(readFileSync('public/anomaly-stats.json', 'utf8'))
    const slugs = new Set(anomalies.map((r: { slug?: string; id: string }) => r.slug ?? r.id))
    expect(Object.keys(QUESTIONS).sort()).toEqual(FACTORS.map(f => f.slug).sort())
    for (const { signals } of Object.values(QUESTIONS)) {
      expect(new Set(signals).size).toBe(3)
      for (const id of signals) expect(slugs.has(id)).toBe(true)
    }
  })
})
