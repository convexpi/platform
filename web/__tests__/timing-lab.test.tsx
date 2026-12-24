import { createHash, webcrypto } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { render, screen, fireEvent } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { compareTiming, dailyCsv, HASH, PANEL } from '@/lib/timing-lab'
import { TimingLab } from '@/app/research/timing/timing-lab'

import { downloadFile } from '@/app/research/timing/download'

vi.mock('@/app/research/timing/download', () => ({ downloadFile: vi.fn() }))

const raw = readFileSync('public' + PANEL)
const comparison = compareTiming(raw.toString())

afterEach(() => vi.unstubAllGlobals())

describe('Industry timing v1', () => {
  it('reproduces the fixed gross comparison and separates return and holding differences', () => {
    expect(createHash('sha256').update(raw).digest('hex')).toBe(HASH)
    expect(comparison.days).toHaveLength(6873)
    expect(comparison.monthly).toBeCloseTo(0.308564796512, 10)
    expect(comparison.session).toBeCloseTo(0.371812649630, 10)
    expect(comparison.changed).toBe(5582)
    expect(comparison.different).toBe(5562)
    expect(dailyCsv(comparison).split('\n')).toHaveLength(6874)
  })

  it('keeps the weekend boundary and catches up only on a trading month-end', () => {
    const on = (date: string) => comparison.days.find(r => r.date === date)!
    expect(on('2000-01-03').session.signal).toBe('1999-12-31')
    expect(on('2000-05-01').monthly.signal).toBe('2000-03-31')
    expect(on('2000-05-01').session.signal).toBe('2000-04-30')
    expect(on('2000-05-01').session.shorts).toBe('NoDur, Durbl, Chems')
    expect(on('2000-05-31').monthly).toEqual(on('2000-05-31').session)
    expect(on('2000-06-01').session.signal).toBe('2000-05-31')
  })

  it('requires a prediction, refuses changed inputs and lets the learner retry and revise', async () => {
    vi.stubGlobal('crypto', webcrypto)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response('wrong'))
      .mockResolvedValueOnce(new Response(raw)))
    render(<TimingLab />)
    const run = screen.getByRole('button', { name: 'Run both rules' })
    expect(run).toBeDisabled()
    fireEvent.click(screen.getByLabelText('Yes, all match'))
    fireEvent.click(run)
    expect(await screen.findByRole('alert')).toHaveTextContent('verify')
    expect(screen.queryByText('0.371813')).toBeNull()
    fireEvent.click(run)
    expect(await screen.findByText('0.371813')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'May 31' }))
    expect(screen.getAllByText('0.4067%')).toHaveLength(2)
    const fill = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
    const check = screen.getByRole('button', { name: 'Check my numbers' })
    expect(check).toBeDisabled()
    fill(/Sharpe change/, '0.06')
    fill(/First day A/, '2000-05-01')
    fill(/equal-returns/, 'The short list changes on May 1.')
    fill(/Name one limitation/, 'Allow for costs.')
    fireEvent.click(check)
    expect(screen.getByText(/Subtract A/)).toBeVisible()
    expect(screen.getByRole('button', { name: /Download draft/ })).toBeVisible()
    fill(/Sharpe change/, '0.063')
    fill(/First day A/, '2000-05-31')
    fireEvent.click(check)
    const report = screen.getByRole('button', { name: /Download report/ })
    fireEvent.click(report)
    const [, text] = vi.mocked(downloadFile).mock.calls[0]
    expect(text).toContain('Yes, all match')
    expect(text).toContain('Allow for costs.')
    fill(/First day A/, '2000-05-30')
    expect(screen.queryByRole('button', { name: /Download report/ })).toBeNull()
  })
})
