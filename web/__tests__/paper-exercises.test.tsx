import { describe, expect, it } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { Weights } from '@/app/research/reversal-timing/weights'
import { EarningsExperiment } from '@/app/research/earnings-clock/experiment'
import { reversalWeights, weightsCsv, windows, type WindowName } from '@/lib/reversal-timing'
import { earningsPath, fits } from '@/lib/earnings-clock'

describe('Appendix C timing', () => {
  it('matches C.9 at every lag and separates coefficient weights from shares', () => {
    const { rows, start, total } = reversalWeights('paper')
    expect(start).toBe(22)
    expect(total).toBe(420)
    for (const { lag, count } of rows) expect(count).toBe(lag <= 21 ? lag - 1 : 42 - lag)
    expect(rows.slice(0, 5).reduce((sum, r) => sum + r.count, 0)).toBe(10)
    expect(rows.filter(r => r.weight === 1).map(r => r.lag)).toEqual([21, 22])
  })

  it.each(Object.keys(windows) as WindowName[])('accounts for every pair and CSV row in %s', mode => {
    const { rows, total, length, start } = reversalWeights(mode)
    expect(rows.reduce((sum, r) => sum + r.share, 0)).toBeCloseTo(100)
    expect(rows.reduce((sum, r) => sum + r.weight, 0)).toBeCloseTo(21)
    expect(rows.reduce((sum, r) => sum + r.count, 0)).toBe(total)
    const csv = weightsCsv(rows).trim().split('\n')
    expect(csv).toHaveLength(42)
    for (const r of rows) {
      const days = Array.from({ length }, (_, i) => i + 1).filter(d => d + r.lag >= start && d + r.lag <= start + 20)
      expect(r.count).toBe(days.length)
      if (days.length) expect([r.first, r.last]).toEqual([days[0], days.at(-1)])
      expect(csv[r.lag]).toBe([r.lag, r.count, r.weight.toFixed(6), r.share.toFixed(6)].join(','))
    }
  })

  it('keeps the lag fixed when the skip changes', () => {
    render(<Weights />)
    fireEvent.change(screen.getByRole('slider'), { target: { value: '1' } })
    expect(screen.getByText(/Lag 1 · 0 of 420/)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Remove the skip' }))
    expect(screen.getByText(/Lag 1 · 1 of 420/)).toBeVisible()
    expect(screen.getByText(/Day 20 pairs with day 21/)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Two full months' }))
    expect(screen.getByText(/Lag 1 · 1 of 441/)).toBeVisible()
  })
})

describe('Table 7', () => {
  it('changes just one input per step and reaches the same endpoint', () => {
    expect(fits.map(r => r.fit)).toEqual([10.3, 14.1, 13.7, 17.1])
    for (const first of [true, false]) {
      const path = earningsPath(first)
      expect(path[0].to).toBe(path[1].from)
      expect(path.map(({ from, to }) => (to.fit - from.fit).toFixed(1)))
        .toEqual(first ? ['3.8', '3.0'] : ['3.4', '3.4'])
      for (const { from, to, added } of path) {
        expect(from.rulebook !== to.rulebook).toBe(added === 'rulebook')
        expect(from.surprise !== to.surprise).toBe(added === 'earnings surprise')
      }
    }
  })

  it('keeps the illustrative entry price independent of the regression path', () => {
    render(<EarningsExperiment />)
    expect(screen.getByText('-0.94%')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Rulebook' }))
    expect(screen.getAllByText('+3.4 percentage points')).toHaveLength(2)
    expect(screen.getByText('-0.94%')).toBeVisible()
    fireEvent.change(screen.getByRole('slider'), { target: { value: '105' } })
    expect(screen.getByText('0.00%')).toBeVisible()
    expect(screen.getByText('+5.00%')).toBeVisible()
    expect(screen.getByText(/--entry 105.00/)).toBeVisible()
  })
})
