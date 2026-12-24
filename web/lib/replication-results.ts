import { z } from 'zod'
import saved from '@/public/research/replications.json'
import checks from '@/public/research/osap-checks.json'

const raw = 'https://raw.githubusercontent.com/convexpi/replications/main/results.json'
const digest = z.string().regex(/^[a-f0-9]{64}$/)
const slug = z.string().regex(/^[a-z0-9_]+$/)
const stamp = z.iso.datetime({ offset: true })
const source = z.object({
  source: z.string().regex(/^(kenfrench|yfinance):.+/),
  first: z.iso.date(),
  last: z.iso.date(),
  observations: z.int().positive(),
  frequency: z.enum(['daily', 'monthly']),
  sha256: digest,
  downloaded_at: stamp.nullable(),
})

const card = z.object({
  name: slug,
  module: slug,
  title: z.string().min(1),
  paper_title: z.string().min(1),
  paper_doi: z.string().nullable(),
  pub_year: z.int(),
  start: z.iso.date(),
  end: z.iso.date(),
  frequency: z.enum(['daily', 'weekly', 'monthly']),
  online: z.boolean(),
  in_sample_sharpe: z.number().nullable(),
  oos_sharpe: z.number(),
  recent_sharpe: z.number(),
  sharpe_decay: z.number().nullable(),
  turnover: z.number().nonnegative().nullable(),
  net_oos_sharpe: z.number().nullable(),
  cost_model: z.object({
    method: z.literal('average_turnover'),
    cost_bps: z.number().nonnegative(),
    rebalances_per_year: z.number().positive(),
  }).nullable(),
  caveat: z.string().nullable(),
  verdict: z.enum(['alive', 'decayed', 'dormant', 'weak']),
  osap_acronym: z.string().nullable(),
  osap_correlation: z.number().min(-1).max(1).nullable(),
  replication_quality: z.enum(['clear', 'partial', 'weak', 'unverified']),
  inputs: z.array(source).nonempty(),
  calculated_at: stamp,
  revision: z.string().regex(/^[a-f0-9]{40}(-dirty)?$/).nullable(),
  code_sha256: digest,
}).refine(r =>
  r.start <= r.end && r.end <= r.calculated_at.slice(0, 10) &&
  (r.cost_model === null) === (r.net_oos_sharpe === null) &&
  (r.cost_model === null) === (r.turnover === null) &&
  r.inputs.every(i => i.first <= i.last &&
    (i.last >= r.end || (r.frequency === 'monthly' && i.last.slice(0, 7) === r.end.slice(0, 7) &&
      Date.parse(r.end) - Date.parse(i.last) <= 4 * 86400000)) &&
    i.last <= r.calculated_at.slice(0, 10) &&
    (!i.downloaded_at || Date.parse(i.downloaded_at) <= Date.parse(r.calculated_at)))
)

export type Result = z.infer<typeof card>

// The external check has its own vintage. Never attach overlap dates to a different build.
export function matchedCheck(row: Result) {
  const check = checks[row.name as keyof typeof checks]
  if (!check || !('inputs' in check) || check.osap_acronym !== row.osap_acronym ||
    check.code_sha256 !== row.code_sha256 || row.inputs.length !== Object.keys(check.inputs).length ||
    !row.inputs.every(i => (check.inputs as Record<string, string>)[i.source] === i.sha256)) return null
  const quality = check.quality
  if (quality !== 'weak' && quality !== 'partial' && quality !== 'clear') return null
  return { ...check, quality } as const
}

const snapshot = z.array(card).nonempty().refine(rows =>
  new Set(rows.map(r => r.name)).size === rows.length &&
  rows.every(r => r.calculated_at === rows[0].calculated_at && r.code_sha256 === rows[0].code_sha256)
)
const baseline = snapshot.parse(saved)

export function selectResults(value: unknown) {
  const parsed = snapshot.safeParse(value)
  if (parsed.success) {
    const rows = parsed.data
    const byName = new Map(rows.map(row => [row.name, row]))
    const calculated = Date.parse(rows[0].calculated_at)
    if (calculated >= Date.parse(baseline[0].calculated_at) && calculated <= Date.now() &&
      baseline.every(old => {
        const row = byName.get(old.name)
        return row && row.start <= old.start && row.end >= old.end &&
          (old.cost_model === null || row.cost_model !== null) &&
          old.inputs.every(input => row.inputs.some(i => i.source === input.source &&
            i.first <= input.first && i.last >= input.last && i.observations >= input.observations))
      })) {
      return { results: rows, savedCopy: false, download: raw }
    }
  }
  return { results: baseline, savedCopy: true, download: '/research/replications.json' }
}

export async function loadResults() {
  try {
    const response = await fetch(raw, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(5000) })
    if (response.ok) return selectResults(await response.json())
  } catch {
    // The checked-in snapshot stays available during outages and invalid responses.
  }
  return selectResults(null)
}
