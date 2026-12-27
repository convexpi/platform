import { ResearchActions } from '@/components/forum/interactions'
import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArrowDown, ArrowRight, Download } from 'lucide-react'
import { citationFor, paperFor, studyNames } from '@/lib/replication-citations'
import { compareLink, notes } from '@/lib/replication-notes'
import { selectResults, matchedCheck } from '@/lib/replication-results'
import { scoreYears, sensitivity } from '@/lib/replication-sensitivity'
import archive from '@/public/research/study-results.json'
import { YearTest } from './year-test'

type Props = { params: Promise<{ name: string }> }
export const generateStaticParams = () => studyNames.map(name => ({ name }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params
  const paper = paperFor(name)
  return paper ? {
    title: notes[name].label + ' · Replication — ConvexPi',
    description: paper.question + ' Examine the portfolio, test sensitivity to individual years and reproduce the calculation offline.',
  } : {}
}

const link = 'underline underline-offset-4 decoration-current/50 hover:decoration-current'
const kicker = 'text-xs font-semibold uppercase tracking-[0.16em] text-teal-800'
const number = (n: number | null) => n == null ? '—' : n.toFixed(3)

export default async function ReplicationStudy({ params }: Props) {
  const { name } = await params
  const paper = paperFor(name)
  const row = selectResults(null).results.find(r => r.name === name)
  if (!paper || !row) notFound()
  const run = archive.studies[name as keyof typeof archive.studies]
  const note = notes[name]
  const periods = row.frequency === 'daily' ? 252 : 12
  const { full, trials } = sensitivity(run.years, periods)
  const worst = trials.slice(0, -1).reduce((a, b) => a.compounded < b.compounded ? a : b)
  const interior = run.years.slice(1, -1)
  const half = Math.floor(interior.length / 2)
  const intervals = [interior.slice(0, half), interior.slice(half)]
  const check = matchedCheck(row)
  const notebook = '/research/notebooks/' + name + '.ipynb'
  const repo = 'https://github.com/convexpi/replications/blob/main/'
  const peer = note.peer
  return <article className="max-w-5xl mx-auto px-4 py-9 sm:py-12">
    <nav aria-label="Study navigation" className="flex flex-wrap gap-5 text-sm mb-8 text-muted-foreground">
      <Link href={'/replications#' + name} className="hover:underline">← All replications</Link>
      <Link href="/research" className="hover:underline">Research library</Link>
      <a href="#robustness" className="hover:underline">Robustness test ↓</a>
    </nav>
    <header>
      <p className={kicker}>{note.label} · {row.pub_year}</p>
      <h1 className="text-4xl sm:text-6xl font-serif mt-3 max-w-3xl text-balance leading-[1.06]">{paper.question}</h1>
      <p className="mt-4 max-w-3xl text-muted-foreground text-sm leading-relaxed">
        {paper.authors} ({row.pub_year}) · <a href={citationFor(row).url} className={link}>{row.paper_title} ↗</a>
      </p>
      <div className="mt-6 flex flex-wrap gap-4 sm:gap-6 items-center text-sm font-medium">
        <a download href={notebook} className="inline-flex gap-2 items-center rounded-lg px-4 py-2.5 bg-brand-navy text-white hover:bg-teal-900">
          <Download size={16} aria-hidden /> Download notebook
        </a>
        {peer && <Link className={link} href={compareLink(name)}>Compare with {notes[peer].label} →</Link>}
        {peer && <Link className={link} href={'/research/publication?years=10#' + name}>Compare equal windows around publication →</Link>}
        <a className={link} href="#sources">Sources and code</a>
      </div>
    </header>
    <Link className="text-sm font-semibold text-teal-800 hover:underline" href={'/teams?study=' + name}>Join the replication team →</Link>
    <ResearchActions path={'/replications/' + name} suggestion={note.question}
      evidence={note.label + ' · ' + paper.authors + ' (' + row.pub_year + ')\nAnnualized gross Sharpe from ' +
        row.pub_year + ' · Saved benchmark ' + number(row.oos_sharpe) + ' · Notebook rerun ' + number(run.sharpe) +
        '\n' + run.first + ' to ' + run.last + ' · ' + row.frequency + ' returns'}/>

    <section className="my-8 rounded-xl border bg-card overflow-hidden" aria-label="Gross Sharpe comparison">
      <div className="px-5 py-3 bg-brand-navy text-white flex flex-wrap gap-x-4 gap-y-1 justify-between text-xs">
        <span className="font-medium">Annualized gross Sharpe · {row.frequency} returns</span>
        <span>{row.start} to {row.end}</span>
      </div>
      <dl className="p-5 grid grid-cols-2 md:grid-cols-4 gap-5 tabular-nums">
        {[
          ['Before ' + row.pub_year, number(row.in_sample_sharpe), 'Saved benchmark'],
          ['From ' + row.pub_year, number(row.oos_sharpe), 'Saved benchmark'],
          ['From ' + row.pub_year, number(run.sharpe), 'Notebook rerun'],
          ['From ' + (row.pub_year + 1), number(trials[0].score), 'Rerun from the next January'],
        ].map(([title, value, caption]) => <div key={caption + title}>
          <dt className="text-xs font-medium">{title}</dt>
          <dd className="mt-1 text-3xl font-medium">{value}</dd>
          <dd className="mt-1 text-xs text-muted-foreground">{caption}</dd>
        </div>)}
      </dl>
      <p className="border-t p-5 text-sm leading-relaxed text-muted-foreground">
        {run.matched ? <><strong className="text-teal-800">Input hashes match.</strong> The notebook reproduces the saved result to three decimals.</>
          : <><strong className="text-amber-900">Live inputs changed.</strong> The download used for this notebook has a different hash.
            Both calculations stop at the same date. The chart uses the rerun.</>}
        {' '}The January {row.pub_year} split can include months before publication. The last column drops that year.
      </p>
    </section>

    <div className="grid md:grid-cols-2 gap-6 md:gap-10 mb-7">
      <section>
        <h2 className="font-serif text-3xl">What the paper asks</h2>
        <p className="text-sm leading-6 mt-2">{paper.paper}</p>
      </section>
      <section>
        <h2 className="font-serif text-3xl">What we can test</h2>
        <p className="text-sm leading-6 mt-2">{paper.scope}</p>
      </section>
    </div>
    <figure className="border-y py-6 mb-8">
      <figcaption className={kicker}>How the portfolio is formed</figcaption>
      <ol className="mt-4 flex flex-col md:flex-row gap-3 items-stretch">
        {paper.steps.map((step, index) => <li key={step} className="flex flex-1 flex-col md:flex-row items-center gap-3">
          {index > 0 && <><ArrowRight className="hidden md:block text-muted-foreground shrink-0" size={18} aria-hidden />
            <ArrowDown className="md:hidden text-muted-foreground" size={16} aria-hidden /></>}
          <div className="w-full self-stretch p-4 rounded-lg bg-teal-900/[0.055]">
            <div className="text-teal-800 text-xs font-semibold tracking-wider uppercase mb-2">0{index + 1} · {['Measure', 'Form', 'Trade'][index]}</div>
            <p className="text-sm leading-relaxed">{step}</p>
          </div>
        </li>)}
      </ol>
      {name === 'jegadeesh_short_term_reversal' && <Link className={'inline-block mt-4 text-sm ' + link} href="/research/reversal-timing">See which daily moves a monthly test misses →</Link>}
      {name === 'moskowitz_grinblatt_industry_momentum' && <Link className={'inline-block mt-4 text-sm ' + link} href="/research/timing">Trace the trade after a weekend month-end →</Link>}
    </figure>

    <YearTest years={run.years} periods={periods} name={name} end={run.last} />

    <section className="mt-7 border-b pb-7 grid gap-4 md:grid-cols-2">
      <div>
        <h2 className="font-serif text-3xl">Did the result persist?</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Drop the publication year and final partial year.
          Split the remaining calendar years in two, assigning any extra year to the later period.
          Compare gross Sharpe over these separate windows.</p>
      </div>
      <dl className="grid grid-cols-2 gap-3">
        {intervals.map(window => {
          const { count, score } = scoreYears(window, periods)
          return <div key={window[0].year} className="p-4 bg-card rounded-lg border">
            <dt className="text-sm">{window[0].year}–{window.at(-1)!.year}</dt>
            <dd className="mt-2 text-2xl font-medium tabular-nums">{number(score)}</dd>
            <dd className="mt-1 text-xs text-muted-foreground">{count.toLocaleString('en-US')} observations</dd>
          </div>
        })}
      </dl>
    </section>

    <section className="my-9">
      <h2 className="font-serif text-3xl">Where the strategy can fail</h2>
      <p className="mt-3 text-sm leading-6 max-w-3xl">
        The weakest calendar year before the partial final year was <strong>{worst.year}</strong>.
        Its compounded gross return was <strong>{(worst.compounded * 100).toFixed(1)}%</strong>.
        Leaving it out changes Sharpe from {number(full.score)} to {number(worst.score)}.
        The return series alone cannot explain why.
      </p>
      <div className="mt-5 grid gap-5 md:grid-cols-2 text-sm leading-6">
        <div className="border-l-2 border-amber-700 pl-4">
          <h3 className="font-semibold mb-1">One possible mechanism</h3>{paper.failure}
        </div>
        <div className="border-l-2 border-teal-700 pl-4">
          <h3 className="font-semibold mb-1">A test to run next</h3>{paper.test}
        </div>
      </div>
      <p className="text-sm mt-5 leading-6 text-muted-foreground">
        {row.cost_model ? <>The saved benchmark also reports a net Sharpe of {number(row.net_oos_sharpe)}.
          It spreads {row.cost_model.cost_bps} basis points per side over the year using average one-way turnover
          of {row.turnover} and {row.cost_model.rebalances_per_year} rebalances. Execution costs can vary by trade.</>
          : 'The benchmark has no trading-cost estimate for this portfolio. Fees, slippage and financing could change the result.'}
      </p>
      {check && <p className="text-sm mt-3 leading-6 text-muted-foreground">
        The monthly correlation with <a href="https://www.openassetpricing.com/" className={link}>Open Source Asset Pricing</a> ({check.osap_acronym})
        was <strong>{number(check.correlation)}</strong> across {check.n_months} matched months, {check.first} to {check.last}.
        {check.correlation < 0 ? ' Check which side each portfolio buys before interpreting this negative correlation.' : ' Similar movements can coexist with different average returns.'}
      </p>}
    </section>

    <section id="sources" className="scroll-mt-24 border-t pt-7 text-sm leading-relaxed">
      <h2 className="font-serif text-3xl">Reproduce this study</h2>
      <p className="mt-3 max-w-3xl">Open the <a className={link} download href={notebook}>Jupyter notebook</a> and run all cells with Python 3.10 or later.
        It includes {full.count.toLocaleString('en-US')} derived returns from {run.first} through {run.last}.
        No connection is needed to check the figures. Rebuilding the portfolios requires the original input files.</p>
      <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4 font-medium">
        <a href={repo + 'replications/catalog/' + row.module + '.py'} className={link}>Portfolio code on main ↗</a>
        <a href="/research/replications.json" download className={link}>Saved benchmark</a>
        <a href="/research/study-results.json" download className={link}>All study calculations</a>
        {check && <a href="/research/osap-checks.json" download className={link}>External checks</a>}
      </div>
      <details className="mt-5 rounded-lg border bg-card p-4 text-muted-foreground">
        <summary className="cursor-pointer text-foreground">Dates, input files and checksums</summary>
        <p className="mt-3">Benchmark calculated {archive.benchmark.slice(0, 10)} UTC. Notebook checked {run.checked_at.slice(0, 10)} UTC.
          The archived code includes local changes and may differ from the current repository. Monthly dates label return periods.</p>
        <p className="break-all mt-3">Code SHA-256 · <code className="text-xs">{archive.code_sha256}</code></p>
        <p className="break-all mt-2">Notebook SHA-256 · <code className="text-xs">{run.notebook_sha256}</code></p>
        {run.inputs.map(i => <div key={i.source} className="mt-4 border-t pt-3">
          <p className="font-medium text-foreground break-words">{i.source.replace('kenfrench:', 'Kenneth French · ').replace('yfinance:', 'Yahoo Finance · ')}</p>
          <p>{i.observations.toLocaleString('en-US')} {i.frequency} observations · {i.first} to {i.last}</p>
          <p className="break-all">Rerun input SHA-256 · <code className="text-xs">{i.sha256}</code></p>
          {!run.matched && <p className="break-all">Benchmark input SHA-256 · <code className="text-xs">{row.inputs.find(v => v.source === i.source)?.sha256}</code></p>}
        </div>)}
      </details>
    </section>
  </article>
}
