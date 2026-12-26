import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { completeWindow, horizons, publicationCsv, publicationInputs, publicationOptions, publicationStudy } from '@/lib/publication'
import { PublicationExplorer } from '@/app/research/publication/explorer'

describe('publication windows', () => {
  it('rejects partial, missing, duplicate and nonfinite monthly data', () => {
    const months = Array.from({ length: 12 }, (_, i) => '2025-' + String(i + 1).padStart(2, '0'))
    const returns = months.map((_, i) => i / 100)
    expect(completeWindow(months, returns, 2025, 1)).toEqual(returns)
    expect(completeWindow(months, returns, 2024, 1)).toBeNull()
    expect(completeWindow(months.slice(0, 10), returns, 2025, 1)).toBeNull()
    months[3] = '2025-05'
    expect(completeWindow(months, returns, 2025, 1)).toBeNull()
    months[3] = '2025-04'
    returns[2] = NaN
    expect(completeWindow(months, returns, 2025, 1)).toBeNull()
  })

  it('uses the two full decades adjacent to 1993 and omits 1993 itself', () => {
    const options = publicationOptions({ years: '10' })
    const { rows, lower, positive, lowerPositive, median } = publicationStudy(options)
    expect([rows.length, lower, positive, lowerPositive]).toEqual([16, 11, 14, 9])
    expect(median).toBeCloseTo(-0.15037672, 7)
    expect(publicationCsv(options)).toContain('fama_french_hml,1993,1983,1992,1994,2003,0.556636891,0.502840754,-0.053796137')
    const hml = rows.find(r => r.id === 'fama_french_hml')!
    expect(hml.after.toFixed(3)).toBe('0.503')
    expect(hml.change.toFixed(3)).toBe('-0.054')
    expect(rows[0].id).toBe('fama_french_smb')
    expect(rows.at(-1)?.id).toBe('jegadeesh_short_term_reversal')
    const inputs = publicationInputs().trim().split('\n')
    expect(inputs).toHaveLength(17)
    expect(inputs.every(row => row.split(',').length === 720)).toBe(true)
  })

  it('holds the same six names at every horizon and keeps incomplete years out', () => {
    const fixedGroup = publicationStudy({ years: 20, fixed: false }).rows.map(r => r.id).sort()
    expect(fixedGroup).toHaveLength(6)
    horizons.forEach((years, i) => {
      const all = publicationStudy({ years, fixed: false })
      const fixed = publicationStudy({ years, fixed: true })
      expect(all.rows).toHaveLength([16, 16, 10, 6][i])
      expect(all.lower).toBe([8, 11, 8, 6][i])
      expect(fixed.lower).toBe([3, 5, 5, 6][i])
      expect(fixed.rows.map(r => r.id).sort()).toEqual(fixedGroup)
      expect(fixed.excluded).toHaveLength(10)
      expect(fixed.rows.every(r => r.year + years <= 2025)).toBe(true)
      expect(fixed.rows.every(r => r.year - years >= 1967)).toBe(true)
    })
  })

  it('updates counts, exclusions, permalink and Python flags together', () => {
    const initial = publicationOptions({ years: ['5', '20'], fixed: 'true' })
    expect(initial).toEqual({ years: 10, fixed: false })
    render(<PublicationExplorer initial={initial} />)
    fireEvent.click(screen.getByRole('checkbox'))
    expect(screen.getByText('5 of 6')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: /^20 years/ }))
    expect(screen.getByText(/6 of the 6 strategies/)).toBeVisible()
    expect(screen.getByText(/Why 10 strategies/)).toBeVisible()
    expect(screen.getByText(/python3 publication.py/)).toHaveTextContent('--years 20 --fixed')
    expect(screen.getByRole('link', { name: 'Link to this view' })).toHaveAttribute('href', '/research/publication?years=20&fixed=1')
  })
})
