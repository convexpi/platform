import { render, screen, fireEvent } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ReplicationsPage from '@/app/replications/page'
import { loadResults, matchedCheck, selectResults } from '@/lib/replication-results'
import saved from '@/public/research/replications.json'

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => { throw new Error('offline') },
}))

afterEach(() => { vi.unstubAllGlobals() })

describe('replication results', () => {
  it('only attaches independent comparison dates to the same inputs, code and signal', () => {
    const { results } = selectResults(null)
    const checks = results.map(matchedCheck).filter(c => c !== null)
    expect(checks).toHaveLength(14)
    expect(checks.every(c => c.last === '2024-12' && c.n_months >= 36)).toBe(true)
    const row = results.find(r => r.osap_acronym === 'BetaFP')!
    expect(matchedCheck(row)).toMatchObject({ first: '1966-07', n_months: 702, correlation: -0.411 })
    expect(matchedCheck({ ...row, code_sha256: '0'.repeat(64) })).toBeNull()
    expect(matchedCheck({ ...row, osap_acronym: 'BM' })).toBeNull()
    expect(matchedCheck({ ...row, inputs: row.inputs.slice(1) })).toBeNull()
    expect(matchedCheck({ ...row, inputs: row.inputs.map(i => ({ ...i, sha256: '1'.repeat(64) })) })).toBeNull()
  })

  it('accepts the complete run with source dates, verified hashes and modeled costs', () => {
    const { results, savedCopy } = selectResults(saved)
    expect(savedCopy).toBe(false)
    expect(results).toHaveLength(22)
    expect(results.filter(r => r.cost_model)).toHaveLength(4)
    expect(results.every(r => r.inputs.every(i => i.downloaded_at))).toBe(true)
  })

  it('rejects missing, duplicate, mixed, stale, malformed and shortened results as a unit', () => {
    const [first, ...rest] = saved
    for (const change of [
      { oos_sharpe: 'unknown' }, { inputs: [] }, { calculated_at: '2020-01-01T00:00:00Z' },
      { start: '2010-01-01' }, { end: '2025-05-31' }, { module: '../x' },
      { inputs: [{ ...first.inputs[0], sha256: 'bad' }] },
      { inputs: [{ ...first.inputs[0], last: '2020-01-01' }] },
      { inputs: [{ ...first.inputs[0], observations: 10 }] },
      { cost_model: null, turnover: null, net_oos_sharpe: null },
    ]) expect(selectResults([{ ...first, ...change }, ...rest]).savedCopy).toBe(true)
    expect(selectResults(rest).savedCopy).toBe(true)
    expect(selectResults([...saved, first]).savedCopy).toBe(true)
  })

  it('falls back after a network failure or an invalid JSON response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValueOnce(new Response('<html>')))
    expect((await loadResults()).savedCopy).toBe(true)
    expect((await loadResults()).savedCopy).toBe(true)
  })

  it('filters the 22 portfolio rules and retains signed OSAP comparisons', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
    const { container } = render(await ReplicationsPage())
    expect(screen.getAllByText('Portfolio rule.')).toHaveLength(22)
    const filter = screen.getByLabelText('Evidence')
    fireEvent.change(filter, { target: { value: 'comparable' } })
    expect(screen.getByRole('status')).toHaveTextContent('16 of 22')
    fireEvent.change(filter, { target: { value: 'costs' } })
    expect(screen.getByRole('status')).toHaveTextContent('4 of 22')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'BetaFP' } })
    expect(screen.getByText(/No replications match/)).toBeVisible()
    fireEvent.change(filter, { target: { value: 'checked' } })
    expect(screen.getByText('partial -0.41')).toBeVisible()
    expect(container.querySelectorAll('tbody tr')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(container.querySelectorAll('tbody tr')).toHaveLength(22)
  })

  it('keeps the checked snapshot, cost details and DOI links accessible offline', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
    const { container } = render(await ReplicationsPage())
    expect(screen.getByText('Saved results')).toBeVisible()
    expect(container.querySelectorAll('tbody tr')).toHaveLength(saved.length)
    expect(container.querySelector('a[href="/research/replications.json"]')).toBeTruthy()
    expect(container.querySelector('a[href$="/catalog/fama_french_profitability.py"]')).toBeTruthy()
    expect(container.querySelector('a[href^="https://doi.org/"]')).toBeTruthy()
    const details = container.querySelector('tbody details')!
    fireEvent.click(details.querySelector('summary')!)
    expect(details).toHaveAttribute('open')
    expect(details).toHaveTextContent('10 bps per side')
    expect(details).toHaveTextContent(saved[0].inputs[0].sha256)
    expect(container.textContent).toContain('Gross returns only')
  })
})
