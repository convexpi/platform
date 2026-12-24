import { describe, expect, it } from 'vitest'
import {
  averageGradeRatio, drawdownPercent, LEGACY_OOS_DAYS, expectedMaxZ, normInv, selectionAdjustedSharpe, selectionHurdle,
} from '@/lib/lab-scoring'

describe('normInv', () => {
  it('matches standard quantiles', () => {
    expect(normInv(0.5)).toBeCloseTo(0, 9)
    expect(normInv(0.975)).toBeCloseTo(1.959964, 5)
    expect(normInv(0.01)).toBeCloseTo(-2.326348, 5)
    expect(normInv(0.999)).toBeCloseTo(3.090232, 5)
  })

  it('rejects probabilities outside (0, 1)', () => {
    expect(() => normInv(0)).toThrow(RangeError)
    expect(() => normInv(1)).toThrow(RangeError)
  })
})

describe('expectedMaxZ', () => {
  it('is zero for a single trial: no selection, no penalty', () => {
    expect(expectedMaxZ(1)).toBe(0)
    expect(expectedMaxZ(0)).toBe(0)
  })

  it('is close to the simulated expected maximum of n standard normals', () => {
    // Monte Carlo reference values: E[max] = 1.539 (n=10), 2.508 (n=100).
    expect(expectedMaxZ(10)).toBeCloseTo(1.54, 1)
    expect(expectedMaxZ(100)).toBeCloseTo(2.51, 1)
  })

  it('grows with the number of trials', () => {
    const values = [2, 5, 10, 50, 200].map(expectedMaxZ)
    for (let i = 1; i < values.length; i++) expect(values[i]).toBeGreaterThan(values[i - 1])
  })
})

describe('selectionAdjustedSharpe', () => {
  it('leaves a single submission unchanged', () => {
    expect(selectionAdjustedSharpe(1.2, 1, 377)).toBe(1.2)
  })

  it('ranks one considered submission above the luckier best of many', () => {
    const careful = selectionAdjustedSharpe(1.0, 1, 377)!
    const sprayed = selectionAdjustedSharpe(1.6, 30, 377)!
    expect(careful).toBeGreaterThan(sprayed)
  })

  it('penalises less on a longer holdout, where luck is smaller', () => {
    expect(selectionHurdle(10, 1000)).toBeLessThan(selectionHurdle(10, 377))
  })

  it('falls back to the legacy holdout length for grades without oos_days', () => {
    expect(selectionHurdle(10, null)).toBe(selectionHurdle(10, LEGACY_OOS_DAYS))
  })

  it('passes null through', () => {
    expect(selectionAdjustedSharpe(null, 5, 377)).toBeNull()
  })
})


describe('lab-v2 reporting', () => {
  it('renders a loss fraction and preserves old demo percentage points', () => {
    expect(drawdownPercent(0.3432)).toBe('34.3%')
    expect(drawdownPercent(-12.4)).toBe('12.4%')
    expect(drawdownPercent(0)).toBe('0.0%')
    expect(drawdownPercent(null)).toBe('—')
  })

  it('uses saved, capped ratios, including zero and negative results', () => {
    const grades = [1, 0, -0.4, null].map(overfitting_ratio => ({ overfitting_ratio }))
    expect(averageGradeRatio(grades)).toBeCloseTo(0.2)
    expect(averageGradeRatio([{ overfitting_ratio: null }])).toBeNull()
  })
})
