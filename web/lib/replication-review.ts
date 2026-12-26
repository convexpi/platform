export const outcomes = {
  matched: 'Matched',
  different: 'Different result',
  blocked: 'Couldn’t finish',
}
export type Outcome = keyof typeof outcomes
export type ReviewCounts = Record<Outcome, number>
export function isOutcome(value: unknown): value is Outcome {
  return typeof value === 'string' && Object.hasOwn(outcomes, value)
}

export type Baseline = { first: string; last: string; observations: number; sharpe: number }

export function compareRun(reference: Baseline, count: string, score: string) {
  if (!count || !score) return null
  if (!/^\d+$/.test(count) || !Number.isSafeInteger(Number(count)) || Number(count) < 2 ||
      !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(score) || !Number.isFinite(Number(score))) {
    return 'Enter a whole observation count and a numeric Sharpe ratio.'
  }
  if (Number(count) !== reference.observations) {
    return 'Observation count differs. Compare the first and last dates, missing rows and return frequency.'
  }
  if (Number(score).toFixed(3) !== reference.sharpe.toFixed(3)) {
    return 'Counts match but the Sharpe differs. Check annualization, sample standard deviation and whether costs were deducted.'
  }
  return 'The count and gross Sharpe match the notebook to three decimal places. Check the dates and inputs too.'
}
