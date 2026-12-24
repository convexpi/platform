/**
 * Private selection-adjusted comparison. The published board ranks raw holdout Sharpes.
 *
 * A user's best out-of-sample Sharpe across N graded submissions is a maximum, and maxima of noisy
 * estimates are biased upward: submit enough random strategies and one will look good on the holdout
 * by luck. Ranking on the raw best therefore rewards hill-climbing the hidden data.
 *
 * We subtract what the best of N *zero-skill* strategies would be expected to score on a holdout of
 * this length — the expected-maximum term from Bailey & López de Prado's deflated Sharpe ratio
 * (2014, eq. 8), using the sampling error of a null Sharpe, sqrt(252 / days), as the spread.
 *
 * We deliberately use the null sampling error rather than the variance across the user's own trials.
 * Cross-trial variance shrinks when someone resubmits near-copies of a lucky hit, which would let
 * clones erase the penalty. With the null spread, every extra submission costs something; honest
 * near-duplicate tweaks are penalised a little more than strictly necessary, which is the lesson.
 */

const EULER_GAMMA = 0.5772156649015329

/** Holdout return days used by grades written before `grade_reports.oos_days` existed. Those grades
 *  re-applied the 252-day warmup to the default 378-day test split, leaving 125 scored days. */
export const LEGACY_OOS_DAYS = 125

/** Inverse standard-normal CDF (Acklam's rational approximation, |error| < 1.2e-9). */
export function normInv(p: number): number {
  if (!(p > 0 && p < 1)) throw new RangeError(`normInv needs 0 < p < 1, got ${p}`)
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239]
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1]
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783]
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416]
  const lo = 0.02425
  if (p < lo) {
    const q = Math.sqrt(-2 * Math.log(p))
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  }
  if (p > 1 - lo) return -normInv(1 - p)
  const q = p - 0.5
  const r = q * q
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
}

/** Expected maximum of `n` independent standard normals (Bailey & López de Prado approximation). */
export function expectedMaxZ(n: number): number {
  if (!Number.isFinite(n) || n <= 1) return 0
  return (1 - EULER_GAMMA) * normInv(1 - 1 / n) + EULER_GAMMA * normInv(1 - 1 / (n * Math.E))
}

/** The OOS Sharpe the best of `trials` zero-skill strategies would post on a holdout of `days` days. */
export function selectionHurdle(trials: number, days: number | null | undefined): number {
  const t = days && days > 1 ? days : LEGACY_OOS_DAYS
  return Math.sqrt(252 / t) * expectedMaxZ(trials)
}

/** Best OOS Sharpe minus the luck a field of `trials` attempts would produce. Null in, null out. */
export function selectionAdjustedSharpe(best: number | null, trials: number, days: number | null | undefined) {
  return best == null ? null : best - selectionHurdle(trials, days)
}

/** A positive loss fraction on graded reports. Old demo imports used negative percentage points. */
export function drawdownPercent(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${(value < 0 ? -value : value * 100).toFixed(1)}%`
}

/** Use the grader's stored convention, including zero for a nonpositive training baseline. */
export function averageGradeRatio(reports: { overfitting_ratio: number | null }[]) {
  const values = reports.map(r => r.overfitting_ratio).filter((v): v is number => v != null && Number.isFinite(v))
  return values.length ? values.reduce((total, v) => total + v, 0) / values.length : null
}
