import Link from 'next/link'
import { Catalog } from './catalog'
import { compareLink, notes } from '@/lib/replication-notes'
import { citationFor, paperFor } from '@/lib/replication-citations'
import type { Metadata } from 'next'
import { readFileSync } from 'fs'
import { join } from 'path'
import { loadResults, matchedCheck, type Result } from '@/lib/replication-results'
import { createClient } from '@/lib/supabase/server'

export const revalidate = 3600

// OSAP acronyms that the anomaly tracker stores under a different key.
const ACRONYM_ALIAS: Record<string, string> = { Mom12m: 'momentum' }

// Map an OSAP acronym -> anomaly-tracker slug, so a replication can link to its decay history.
function loadAnomalySlugs(): Record<string, string> {
  try {
    const raw = readFileSync(join(process.cwd(), 'public/anomaly-stats.json'), 'utf8')
    const map: Record<string, string> = {}
    for (const a of JSON.parse(raw).anomalies as { slug?: string; id: string; osap_acronym?: string }[]) {
      if (a.osap_acronym) map[a.osap_acronym] = a.slug ?? a.id
    }
    return map
  } catch {
    return {}
  }
}

export const metadata: Metadata = {
  title: 'Replications — ConvexPi',
  description:
    'Compare historical returns around publication, inspect sample dates and costs, and open replication code or notebooks.',
}

const REPO = 'https://github.com/convexpi/replications'

const STUDY_LINKS: Record<string, string> = {
  moskowitz_grinblatt_industry_momentum: 'industry',
  jegadeesh_titman_momentum: 'momentum',
  fama_french_hml: 'value',
  fama_french_smb: 'size',
}

function period(date: string, frequency: string) {
  return frequency === 'monthly' ? date.slice(0, 7) : date
}

function MobileLabel({ children }: { children: string }) {
  return <span aria-hidden="true" className="block lg:hidden font-sans font-medium text-xs text-muted-foreground mb-1">{children}</span>
}

function Evidence({ result: r }: { result: Result }) {
  const costs = r.cost_model
  const note = notes[r.name]
  const check = matchedCheck(r)
  return (
    <details className="mt-2 text-xs leading-relaxed max-w-sm text-muted-foreground">
      <summary className="cursor-pointer underline underline-offset-4 text-foreground">
        Data and costs · Portfolio rule<span className="sr-only"> for {r.title}</span>
      </summary>
      <div className="mt-2 border-l-2 border-border pl-3 space-y-2">
        {note && <div className="space-y-2">
          <p><strong className="text-foreground">Portfolio rule. </strong>{note.method}</p>
          <p><strong className="text-foreground">Ask next. </strong>{note.question}</p>
        </div>}
        <p>Recent gross Sharpe {fmt(r.recent_sharpe, true)} from January {Number(r.end.slice(0, 4)) - 10} through {period(r.end, r.frequency)}.</p>
        {check && <p>OSAP {check.osap_acronym} · {check.n_months.toLocaleString('en-US')} paired months,
          {' '}{check.first} to {check.last}. Signed correlation {check.correlation.toFixed(3)}.
          Checked {check.checked_at.slice(0, 10)} UTC.</p>}
        <p>{costs ? <>Estimated at {costs.cost_bps} bps per side × twice the average one-way turnover
          ({r.turnover}) × {costs.rebalances_per_year} rebalances per year, spread evenly across periods.</>
          : 'Gross returns only. Trading costs were not estimated.'}</p>
        {r.inputs.map(input => (
          <div className="break-words" key={input.source}>
            {input.source.startsWith('yfinance:') ? (
              <details>
                <summary className="cursor-pointer font-medium text-foreground">Yahoo Finance · {input.source.split(' ').length} tickers</summary>
                <p>{input.source.slice('yfinance:'.length)}</p>
              </details>
            ) : <p className="font-medium text-foreground break-all">{input.source.replace('kenfrench:', 'Ken French · ')}</p>}
            <p>{input.observations.toLocaleString('en-US')} {input.frequency} observations from{' '}
              {period(input.first, input.frequency)} to {period(input.last, input.frequency)}.</p>
            <p>{input.downloaded_at ? `Downloaded ${input.downloaded_at.slice(0, 10)} UTC` : 'Download date unknown'}</p>
            <p>Input SHA-256 <code className="break-all">{input.sha256}</code></p>
          </div>
        ))}
      </div>
    </details>
  )
}

const OSAP_STYLE: Record<string, string> = {
  clear: 'bg-emerald-100 text-emerald-700',
  partial: 'bg-amber-100 text-amber-700',
  weak: 'bg-slate-100 text-slate-600',
  unverified: 'bg-slate-50 text-slate-400',
}

const VERDICT_STYLE: Record<string, string> = {
  alive: 'bg-emerald-100 text-emerald-700',
  decayed: 'bg-amber-100 text-amber-700',
  dormant: 'bg-red-100 text-red-600',
  weak: 'bg-slate-100 text-slate-600',
}

function fmt(x: number | null, sign = false): string {
  if (x === null || x === undefined || Number.isNaN(x)) return '—'
  return sign ? (x >= 0 ? `+${x.toFixed(2)}` : x.toFixed(2)) : x.toFixed(2)
}

export default async function ReplicationsPage() {
  const { results: original, savedCopy, download } = await loadResults()
  const results = original.map(r => {
    const check = matchedCheck(r)
    return check ? { ...r, osap_correlation: check.correlation, replication_quality: check.quality } : r
  })
  const run = results[0]

  // Resolve each paper DOI to its on-site wiki id so we can link to it.
  const dois = results.map(r => citationFor(r).doi).filter(Boolean) as string[]
  const doiToId: Record<string, string> = {}
  try {
    const db = await createClient()
    const { data } = await db.from('papers').select('id, doi').in('doi', dois)
    for (const row of (data ?? []) as { id: string; doi: string }[]) {
      if (row.doi) doiToId[row.doi] = row.id
    }
  } catch {
    // The DOI still links to the paper when the wiki directory is unavailable.
  }

  const anomalySlug = loadAnomalySlugs()

  // OSAP cross-validation coverage, for the summary strip.
  const validated = results.filter(r => r.osap_correlation != null)
  const overlaps = results.map(matchedCheck).filter(c => c !== null)
  const tierCount = (t: string) => validated.filter(r => r.replication_quality === t).length
  const medAgreement = (() => {
    const a = validated.map(r => Math.abs(r.osap_correlation as number)).sort((x, y) => x - y)
    if (!a.length) return null
    const m = Math.floor(a.length / 2)
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2
  })()

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl">
      {/* Header */}
      <div className="mb-8 max-w-2xl">
        <p className="text-xs font-semibold tracking-[0.15em] text-muted-foreground uppercase mb-3">
          Open Replication Library
        </p>
        <h1 className="font-serif text-4xl text-foreground mb-4 leading-tight">
          Which strategies survive out of sample?
        </h1>
        <p className="text-muted-foreground leading-relaxed">
          Compare each strategy before and from its publication year. Sample dates vary by strategy.
          Open a strategy title for the paper, portfolio diagram, year-by-year test and offline notebook.
          Each study uses a fixed benchmark. Live results can change on rerun. Inspect the{' '}
          <a href={REPO} target="_blank" rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-foreground">source code</a> or{' '}
          <Link className="underline underline-offset-4" href="/research">experiment with four fixed samples</Link>.
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          {results.filter(r => r.net_oos_sharpe != null).length} of {results.length} strategies report a net Sharpe.
          The table spreads estimated costs across periods using average turnover.
          The industry experiment charges costs on each rebalance. Check the dates and method before comparing.
        </p>
        <div className="mt-4 border-l-2 border-border pl-3 text-sm text-muted-foreground">
          <p><strong className="text-foreground">{savedCopy ? 'Saved results' : 'Repository results'}</strong>
            {' · '}Calculated {run.calculated_at.slice(0, 10)} UTC{' · '}
            <a className="underline underline-offset-4" href={download}>Results and inputs (JSON)</a>
            {' · '}<a className="underline underline-offset-4" download href="/research/replication-studies.zip">All 22 offline notebooks (ZIP)</a>
          </p>
          {savedCopy && <p>The repository did not provide a complete, equally recent run. Showing the checked copy bundled with the site.</p>}
          <details className="mt-1 text-xs">
            <summary className="cursor-pointer">Calculation details</summary>
            <p>Each row shows the return sample. Open Data and costs for the underlying file dates.
              OSAP comparisons are updated separately.</p>
            <p>Code revision <code className="break-all">{run.revision ?? 'unknown'}</code></p>
            {run.revision?.endsWith('-dirty') && <p>This run includes local code changes beyond the listed commit.</p>}
            <p>Code SHA-256 <code className="break-all">{run.code_sha256}</code></p>
          </details>
        </div>
      </div>

      <p className="mb-6 text-sm">
        <Link className="block text-teal-800 underline underline-offset-4 mb-3" href="/research/publication">
          Compare equal windows before and after publication →
        </Link>
        How much does rounding matter?{' '}
        <Link href="/research/false-discoveries" className="text-teal-800 underline underline-offset-4">
          Check all nine rows of Chen’s false discovery table →
        </Link>
      </p>
      <Link href="/research/compare" className="flex flex-wrap gap-4 items-center justify-between bg-brand-navy text-white px-5 py-5 mb-6 rounded-xl hover:bg-teal-950">
        <div><h2 className="font-serif text-2xl">Two strategies, one calendar</h2>
          <p className="text-sm mt-1 text-white/85">Compare 16 reconstructions on matching months. Download the returns and check the math.</p>
        </div>
        <span className="text-sm font-medium">Open comparison →</span>
      </Link>

      {/* OSAP validation summary */}
      {validated.length > 0 && (
        <div className="mb-8 rounded-lg border border-border bg-secondary/30 px-5 py-4">
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <div>
              <span className="font-serif text-2xl text-foreground">{validated.length}</span>
              <span className="text-sm text-muted-foreground ml-1.5">of {results.length} cross-checked against OSAP</span>
            </div>
            {medAgreement != null && (
              <div className="text-sm text-muted-foreground">
                median |r| <span className="font-mono font-semibold text-foreground">{medAgreement.toFixed(2)}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">{tierCount('clear')} clear</span>
              <span className="font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">{tierCount('partial')} partial</span>
              <span className="font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{tierCount('weak')} weak</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-3 leading-relaxed max-w-3xl">
            The tagged rows compare monthly returns with the{' '}
            <a href="https://www.openassetpricing.com/" target="_blank" rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-foreground">Open Source Asset Pricing</a>{' '}
            long–short series (Chen &amp; Zimmermann). The table shows signed correlation. The labels use magnitude,
            with clear at 0.70 or above, partial from 0.40 to below 0.70 and weak below 0.40.
            A negative sign means the returns tended to move in opposite directions. Check which leg each source buys.
          </p>
          {overlaps.length > 0 && <p className="text-xs mt-2 leading-relaxed max-w-3xl">
            {overlaps.length} checks use the same code and input files as the displayed strategies.
            The latest paired month is {overlaps.map(c => c.last).sort().at(-1)}. These{' '}
            <a className="underline underline-offset-4" href="/research/osap-checks.json" download>separate checks (JSON)</a>{' '}
            replace the correlations carried in the results file for matching rows. Open Data and costs for exact dates.
          </p>}
        </div>
      )}

      <details className="mb-5 text-sm text-muted-foreground max-w-3xl leading-relaxed">
        <summary className="cursor-pointer font-medium text-foreground">How to read the verdicts</summary>
        <p className="mt-2">Apply the rules in order and stop at the first match. A negative recent gross Sharpe gives “dormant”.
          A loss of more than half a positive earlier Sharpe gives “decayed”. An out-of-sample gross Sharpe
          above 0.30 gives “alive”. All remaining rows are “weak”. Treat these as descriptions of gross results. They omit trading costs and statistical uncertainty.</p>
        <p className="mt-2">The recent window starts in January ten years before the final sample year and includes
          the available months of that final year. Open a portfolio rule for its dates and result. A dash under decay means
          the earlier Sharpe was missing or nonpositive.</p>
      </details>
      <Catalog entries={results.map(r => {
        const paper = paperFor(r.name)
        const { doi, url } = citationFor(r)
        const wikiId = doi ? doiToId[doi] : undefined
        const colab = `https://colab.research.google.com/github/convexpi/replications/blob/main/notebooks/${r.name}.ipynb`
        const code = `${REPO}/blob/main/replications/catalog/${r.module}.py`
        const decay = r.sharpe_decay
        const note = notes[r.name]
        return {
          text: [r.name.replaceAll('_', ' '), r.title, r.paper_title, paper?.authors, r.osap_acronym, note?.label].join(' '),
          costs: !!r.cost_model, checked: r.osap_correlation !== null, comparable: !!note?.peer,
          row: (
            <tr key={r.name} id={r.name} className="scroll-mt-24 target:bg-teal-50 max-lg:grid max-lg:grid-cols-2 max-lg:[&>td]:text-left max-lg:[&>td]:min-w-0 lg:hover:bg-secondary/40 transition-colors align-top">
              <td className="col-span-full px-4 py-3">
                <div className="font-medium text-foreground">{paper
                  ? <Link className="underline decoration-teal-700/50 underline-offset-4 hover:text-teal-800" href={'/replications/' + r.name}>
                    {r.name === 'novy_marx_profitability' || r.name === 'fama_french_op_profitability' ? note.label : r.title} →
                  </Link> : r.title}</div>
                {r.name === 'novy_marx_profitability' && <p className="text-xs mt-1 font-medium text-amber-800">Proxy · Uses operating profitability in place of gross profits to assets.</p>}
                <div className="text-xs text-muted-foreground mt-0.5">
                  {wikiId ? (
                    <Link href={`/papers/${wikiId}`} className="hover:underline underline-offset-4">
                      {r.paper_title}
                    </Link>
                  ) : url ? (
                    <a href={url} target="_blank" rel="noopener noreferrer"
                      className="hover:underline underline-offset-4">
                      {r.paper_title}
                    </a>
                  ) : r.paper_title}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {period(r.start, r.frequency)} to {period(r.end, r.frequency)} · {r.frequency} · {r.online ? 'Live inputs on rerun' : 'Cached inputs'}
                </div>
                {STUDY_LINKS[r.name] && <Link className="text-xs underline underline-offset-4"
                  href={`/research?study=${STUDY_LINKS[r.name]}#studies`}>Change the split →</Link>}
                {note?.peer && <Link className="block text-xs underline underline-offset-4 text-teal-800 mt-1"
                  href={compareLink(r.name)}>Compare with {notes[note.peer].label} →</Link>}
                <Evidence result={r} />
                {r.caveat && (
                  <details className="text-xs text-amber-800 dark:text-amber-300 mt-2 leading-relaxed max-w-md">
                    <summary className="cursor-pointer">Limitations<span className="sr-only"> for {r.title}</span></summary>
                    <p className="mt-1">{r.caveat.replaceAll('**', '')}</p>
                  </details>
                )}
              </td>
              <td className="px-4 py-3 text-right font-mono text-muted-foreground"><MobileLabel>Published</MobileLabel>{r.pub_year}</td>
              <td className="px-4 py-3 text-right font-mono text-muted-foreground"><MobileLabel>In-sample Sharpe</MobileLabel>{fmt(r.in_sample_sharpe)}</td>
              <td className={`px-4 py-3 text-right font-mono font-semibold ${
                r.oos_sharpe >= 0.3 ? 'text-emerald-600' : r.oos_sharpe >= 0 ? 'text-amber-600' : 'text-red-500'
              }`}>
                <MobileLabel>Out-of-sample Sharpe</MobileLabel>
                {fmt(r.oos_sharpe, true)}
                <div className="text-xs font-normal text-muted-foreground whitespace-nowrap mt-1">
                  Net {fmt(r.net_oos_sharpe, true)}
                </div>
              </td>
              <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                <MobileLabel>Decay</MobileLabel>
                {decay === null || decay === undefined ? '—' : decay < 0 ? 'improved' : `${Math.round(decay * 100)}%`}
              </td>
              <td className="px-4 py-3 text-right">
                <MobileLabel>Verdict</MobileLabel>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${VERDICT_STYLE[r.verdict] ?? 'bg-slate-100 text-slate-600'}`}>
                  {r.verdict}
                </span>
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap">
                <MobileLabel>OSAP agreement</MobileLabel>
                {r.osap_correlation != null ? (() => {
                  const slug = (r.osap_acronym && (anomalySlug[r.osap_acronym] ?? ACRONYM_ALIAS[r.osap_acronym])) || null
                  const signed = fmt(r.osap_correlation, true)
                  const tag = (
                    <span title={`${r.replication_quality} match with OSAP ${r.osap_acronym ?? ''} (r = ${signed})${slug ? ' · view decay history' : ''}`}
                      className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${OSAP_STYLE[r.replication_quality ?? 'unverified'] ?? OSAP_STYLE.unverified}`}>
                      {r.replication_quality} {signed}
                    </span>
                  )
                  return slug ? <Link href={`/anomalies/${slug}`}>{tag}</Link> : tag
                })() : (
                  <span className="text-xs text-muted-foreground/50">—</span>
                )}
              </td>
              <td className="col-span-full px-4 py-3 text-right whitespace-nowrap">
                <a href={colab} target="_blank" rel="noopener noreferrer"
                  className="text-xs text-teal-800 hover:underline font-medium">Colab</a>
                <span className="text-border mx-1.5">·</span>
                <a href={code} target="_blank" rel="noopener noreferrer"
                  className="text-xs text-muted-foreground hover:text-foreground">code</a>
              </td>
            </tr>
          ),
        }
      })}>
      <thead className="max-lg:sr-only">
        <tr className="bg-secondary border-b border-border">
          <th className="text-left px-4 py-3 text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">Strategy</th>
          <th className="text-right px-4 py-3 text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">Pub.</th>
          <th className="text-right px-4 py-3 text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">IS</th>
          <th className="text-right px-4 py-3 text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">OOS</th>
          <th className="text-right px-4 py-3 text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">Decay</th>
          <th className="text-right px-4 py-3 text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">Verdict</th>
          <th className="text-right px-4 py-3 text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase" title="Correlation of our reconstruction with the OSAP single-name long-short returns">vs OSAP</th>
          <th className="text-right px-4 py-3 text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">Run</th>
        </tr>
      </thead>
      </Catalog>

      {/* Notes + contribute */}
      <div className="mt-6 text-xs text-muted-foreground leading-relaxed space-y-1">
        <p>
          IS and OOS show annualized gross Sharpe before and from January of the publication year.
          That January can precede publication. Decay measures the fraction of the earlier Sharpe lost.
          Net estimates include modeled trading costs. A dash means the estimate is unavailable.
          The OSAP column reports signed correlation with Open Source Asset Pricing returns.
        </p>
      </div>

      <div className="mt-8 rounded-lg border border-border bg-secondary/40 px-6 py-6">
        <h2 className="font-serif text-xl text-foreground mb-2">Add your own replication</h2>
        <p className="text-sm text-muted-foreground leading-relaxed mb-4 max-w-2xl">
          Recompute a strategy from building blocks, score it out of sample, and open a pull request.
          CI checks the contract and compares pinned results where available. Multiple takes
          on the same paper are welcome — the disagreement is the lesson.
        </p>
        <div className="flex flex-wrap gap-4 text-sm">
          <a href={`${REPO}/blob/main/CONTRIBUTING.md`} target="_blank" rel="noopener noreferrer"
            className="font-medium text-[#C9A34E] hover:text-[#b8922d]">Contribution guide ↗</a>
          <a href={REPO} target="_blank" rel="noopener noreferrer"
            className="font-medium text-[#C9A34E] hover:text-[#b8922d]">convexpi/replications ↗</a>
          <Link href="/playground" className="font-medium text-[#C9A34E] hover:text-[#b8922d]">Try the playground →</Link>
        </div>
      </div>
    </div>
  )
}
