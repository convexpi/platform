import { render, screen, fireEvent } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Explorer } from '@/app/research/compare/explorer'
import { cards, compare, selection, statistics, strategies } from '@/lib/compare-returns'
import { industry, lessons, notes, stock } from '@/lib/replication-notes'
import panel from '@/public/research/comparison.json'

describe('matched-month replications', () => {
  it('pairs every fixed result with the identical run and a complete monthly panel', () => {
    expect(strategies).toHaveLength(16)
    expect([...cards.keys()].sort()).toEqual(Object.keys(notes).sort())
    expect([...cards.values()].filter(c => !c.online).map(c => c.name).sort()).toEqual([...strategies].sort())
    expect(panel.months).toHaveLength(718)
    panel.months.forEach((date, i) => expect(date).toBe(new Date(Date.UTC(1967, i, 1)).toISOString().slice(0, 7)))
    for (const name of strategies) {
      expect(strategies).toContain(notes[name].peer)
      expect(cards.get(name)?.calculated_at).toBe(panel.calculated_at)
      expect(cards.get(name)?.code_sha256).toBe(panel.code_sha256)
      expect(panel.returns[name]).toHaveLength(panel.months.length)
      expect(panel.returns[name].every(Number.isFinite)).toBe(true)
    }
  })

  it('counts opposite signs strictly and leaves zero-volatility metrics undefined', () => {
    const result = statistics([-1, 0, 1], [1, 0, -1])
    expect(result.correlation).toBeCloseTo(-1)
    expect(result.opposite).toBe(2)
    expect(statistics([1, 1], [1, 2])).toMatchObject({ a: null, correlation: null })
  })

  it('sanitizes unknown, duplicate and out-of-range query parameters', () => {
    const normal = { a: stock, b: industry, start: 1999, end: 2026 }
    expect(selection({ a: '__proto__', b: ['x'], start: 'bad', end: '2000' })).toEqual(normal)
    expect(selection({ a: stock, b: stock, start: '2025', end: '2027' })).toEqual(normal)
    expect(selection({ a: industry, b: industry }).b).toBe(stock)
    for (const { a, b } of lessons) expect(selection({ a, b })).toMatchObject({ a, b })
  })

  it('reproduces independently computed momentum and value results including October', () => {
    const m = compare(selection({}))
    expect(m.rows).toHaveLength(334)
    expect(m.rolling).toHaveLength(299)
    expect(m.rolling[0].month).toBe('2001-12')
    expect(m.rows.at(-1)?.month).toBe('2026-10')
    expect(m.correlation?.toFixed(3)).toBe('0.743')
    expect(m.opposite).toBe(77)
    const v = compare(selection({ a: 'fama_french_hml', b: 'basu_earnings_yield', start: '2020' }))
    expect(v.a?.toFixed(3)).toBe('0.136')
    expect(v.b?.toFixed(3)).toBe('-0.083')
    expect(v.correlation?.toFixed(2)).toBe('0.84')
    expect(v.opposite).toBe(8)
  })

  it('updates downloads, permalink, chart and warning for the selected months', () => {
    render(<Explorer initial={selection({})} />)
    fireEvent.click(screen.getByRole('button', { name: 'Value' }))
    const start = screen.getByLabelText('From January')
    expect(start).toHaveValue('1993')
    fireEvent.change(start, { target: { value: '2020' } })
    const href = screen.getByRole('link', { name: 'Monthly CSV' }).getAttribute('href')!
    const csv = decodeURIComponent(href).split('\r\n')
    expect(csv[0]).toContain('month,fama_french_hml,basu_earnings_yield')
    expect(csv[1]).toMatch(/^2020-01,/)
    expect(csv.at(-2)).toMatch(/^2026-10,/)
    expect(screen.getByRole('link', { name: 'Link to this comparison' }).getAttribute('href')).toContain('start=2020&end=2026')
    const range = screen.getByRole('slider')
    fireEvent.change(range, { target: { value: '0' } })
    expect(range.getAttribute('aria-valuetext')).toContain('2022-12')
    fireEvent.change(start, { target: { value: '1980' } })
    expect(screen.getByText(/includes years before/)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Reset dates' }))
    expect(start).toHaveValue('1993')
  })
})
