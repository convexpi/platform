'use client'

import Link from 'next/link'
import { AskResearch } from '@/components/forum/ask-research'
import { useSharedChoice } from '@/components/forum/use-shared-choice'
import { useState } from 'react'
import { ArrowUpRight, Download } from 'lucide-react'
import { STUDIES, studyData, summarize } from '@/lib/studies'

const fmt = (v: number | null) => v == null ? '—' : v.toFixed(2)
const link = 'underline decoration-current/40 underline-offset-4 hover:decoration-current'

function RollingChart({ points, split }: {
  points: ReturnType<typeof studyData>['rolling']; split: number
}) {
  const values = points.map(p => p.value ?? 0)
  const top = Math.max(0.5, Math.ceil(Math.max(...values) * 2) / 2)
  const bottom = Math.min(-0.5, Math.floor(Math.min(...values) * 2) / 2)
  const x = (year: number) => 44 + 535 * (year - points[0].year) / (points.length - 1)
  const y = (value: number) => 20 + 150 * (top - value) / (top - bottom)
  const ticks = [points[0].year, 1960, 1980, 2000, points[points.length - 1].year]
  return (
    <svg viewBox="0 0 600 205" className="w-full" role="img"
      aria-label={`Trailing ten-year Sharpe by year ending ${ticks[0]} to ${ticks[4]}. Vertical line at ${split}. Exact values in the table below.`}>
      <rect x={x(split)} y="20" height="150" width={579-x(split)} fill="#077b73" opacity=".06" />
      {[top, 0, bottom].map(v => <g key={v}>
        <text x="36" y={y(v)+4} textAnchor="end" className="fill-muted-foreground text-[13px]">{v.toFixed(1)}</text>
        <line x1="44" x2="579" y1={y(v)} y2={y(v)} stroke={v === 0 ? '#8995a3' : '#e1e5e9'} />
      </g>)}
      {ticks.map(t => <text key={t} x={x(t)} y="194" textAnchor="middle" className="fill-muted-foreground text-[13px]">{t}</text>)}
      <polyline fill="none" stroke="#087669" strokeWidth="2.6" strokeLinejoin="round"
        points={points.map(p => `${x(p.year)},${y(p.value ?? 0)}`).join(' ')} />
      <line x1={x(split)} x2={x(split)} y1="20" y2="170" stroke="#956319" strokeDasharray="4 3" />
      <text x={x(split)} y="13" textAnchor="middle" fill="#855611" fontSize="13">{split}</text>
    </svg>
  )
}

type Study = typeof STUDIES[number]
function StudyExercise({ study }: { study: Study }) {
  const data = studyData(study.id, false)
  const later = (offset: number, costs = false) => fmt(summarize(
    studyData(study.id, costs).years.filter(([year]) => year >= data.split + offset),
  ).sharpe)
  const worst = data.rolling.reduce((a, b) => (a.value ?? Infinity) < (b.value ?? Infinity) ? a : b)
  const [prompt, answer] = {
    industry: [
      'Start in 2000. Predict how much of the later Sharpe remains after a 10 basis point trading cost, then toggle the charge.',
      `The later Sharpe moves from ${later(1)} to ${later(1, true)}. Open Python and inspect turnover on rebalance dates. Which dates account for most of the cost?`,
    ],
    momentum: [
      'Compare a 1993 split with a 2003 split. Which ten years of returns leave the later sample? Does that change your reading of the result?',
      `The later Sharpe changes from ${later(0)} to ${later(10)} when 1993–2002 moves into the earlier sample. Both estimates include the years from 2003 onward, so they share much of the same evidence.`,
    ],
    value: [
      'Find the weakest ten-year window in the chart data. How does it compare with the full period from 1993?',
      `${worst.year - 9}–${worst.year} had a Sharpe of ${fmt(worst.value)}, compared with ${later(0)} from 1993. Adjacent windows share nine years, so a cluster of weak points can reflect a single stretch of poor returns.`,
    ],
    size: [
      'Move the split from 1981 to 1991. Does the later spread keep the same sign? What would you need to know before drawing a conclusion?',
      `The later Sharpe is ${later(0)} from 1981 and ${later(10)} from 1991. Check sampling uncertainty and the effect of very small stocks before interpreting a sign change.`,
    ],
  }[study.id]
  return (
    <div className="mt-5 rounded-lg border-l-2 border-teal-700 bg-secondary/30 p-4 text-sm leading-relaxed">
      <p><strong>Try it. </strong>{prompt}</p>
      <details className="mt-2">
        <summary className="cursor-pointer font-medium text-teal-800">Check your reasoning</summary>
        <p className="mt-2">{answer}</p>
      </details>
    </div>
  )
}

function Experiment({ study }: { study: Study }) {
  const [offset, setOffset] = useSharedChoice<number>('offset',0,[0,1,10])
  const [costs, setCosts] = useSharedChoice('costs',false,study.id === 'industry' ? [false,true] : [false])
  const data = studyData(study.id, costs)
  const split = data.split + offset
  const before = summarize(data.years.filter(([y]) => y < split))
  const after = summarize(data.years.filter(([y]) => y >= split))
  const params = new URLSearchParams({ example: study.id, split: String(split), bps: costs ? '10' : '0' })
  const csv = ['study,split_year,cost_bps,end_year,ten_year_sharpe,sample_end,inputs_checked_utc', ...data.rolling.map(p =>
    [study.id, split, costs ? 10 : 0, p.year, p.value, data.last, data.checked].join(','))].join('\n')
  return (
    <div className="p-5 sm:p-7">
      <div className="grid gap-7 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0">
          <h2 className="font-serif text-3xl">{study.question}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{study.method}</p>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Rolling 10-year Sharpe</h3>
            <a download={`${study.id}-${split}-${costs ? '10' : '0'}bps.csv`}
              href={`data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`}
              className="inline-flex items-center gap-1 text-xs text-teal-800 hover:underline"><Download size={13} /> CSV</a>
          </div>
          <RollingChart points={data.rolling} split={split} />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Each point ends in the year shown. Windows overlap and can span the split. The chart uses complete calendar years.
          </p>
          <details className="text-xs mt-2">
            <summary className="cursor-pointer font-medium">View chart data</summary>
            <div className="max-h-48 overflow-auto mt-2">
              <table className="w-full text-left tabular-nums"><thead><tr><th>Years</th><th>Sharpe</th></tr></thead>
                <tbody>{data.rolling.map(p => <tr key={p.year}><td>{p.year-9}–{p.year}</td><td>{fmt(p.value)}</td></tr>)}</tbody>
              </table>
            </div>
          </details>
        </div>
        <div className="rounded-xl bg-secondary/50 p-5">
          <label className="block text-xs font-semibold uppercase tracking-wider" htmlFor="split">Start the later period</label>
          <select id="split" className="my-3 w-full rounded-md bg-card border px-2 py-2 text-sm"
            value={offset} onChange={e => setOffset(Number(e.target.value))}>
            <option value={0}>Publication year · {data.split}</option>
            <option value={1}>Next full year · {data.split+1}</option>
            <option value={10}>Ten years later · {data.split+10}</option>
          </select>
          <div className="grid grid-cols-2 gap-2 border-y py-4 tabular-nums" aria-live="polite">
            {([[`Before ${split}`, before], [`From ${split}`, after]] as const).map(([label, stat]) =>
              <div key={label}>
                <div className="text-xs text-muted-foreground">{label}</div>
                <div className="text-3xl font-medium my-1">{fmt(stat.sharpe)}</div>
                <div className="text-xs">Sharpe · {stat.days.toLocaleString('en-US')} days</div>
              </div>)}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Historical sample through <time dateTime={data.last}>{data.last}</time>. {Number(data.last.slice(5, 7)) < 12 && 'The final year is partial.'}
          </p>
          {study.id === 'industry' ? <label className="flex gap-2 items-start mt-4 text-sm">
            <input type="checkbox" className="mt-1 accent-teal-800" checked={costs} onChange={e => setCosts(e.target.checked)} />
            Charge 10 bps (0.10%) per unit of absolute weight change at each rebalance
          </label> : <p className="mt-4 text-sm">Gross returns. Trading costs are unavailable for these portfolios.</p>}
          <p className="text-sm mt-4 leading-relaxed text-muted-foreground">{study.limitation}</p>
          <Link href={`/playground?${params}`} className="bg-brand-navy text-white inline-flex gap-2 mt-5 rounded-lg text-sm px-4 py-2.5 items-center hover:bg-teal-900">
            Run this setup in Python <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
      {study.id === 'industry' && <Link href="/research/timing" className="inline-block text-sm font-medium mt-5 underline underline-offset-4">
        Lab exercise 2 · Compare monthly and next-session trades →
      </Link>}
      <div className="mt-4">
        <AskResearch path="/research" label="Ask about this chart"
          view={'/research?study=' + study.id + '&offset=' + offset + '&costs=' + costs + '#studies'}
          suggestion={'How does the ' + split + ' split affect the ' + study.title.toLowerCase() + ' result?'}
          evidence={study.title + ' · ' + (costs ? '10 bps per unit of absolute weight change' : 'Gross returns') +
            '\nAnnualized Sharpe before ' + split + ' · ' + fmt(before.sharpe) + ' (' + before.days + ' days)' +
            '\nFrom ' + split + ' through ' + data.last + ' · ' + fmt(after.sharpe) + ' (' + after.days + ' days)'}/>
      </div>
      <StudyExercise study={study} />
      <details className="mt-5 border-t pt-4 text-sm">
        <summary className="cursor-pointer font-medium">Method, paper and source files · {data.first} to {data.last}</summary>
        <div className="text-muted-foreground space-y-2 mt-3 leading-relaxed">
          <p>We checked the bundled daily files against the factor calendar on <time dateTime={data.checked}>{data.checked}</time> (UTC).
            The original download date is unknown. Newer releases may revise these returns.</p>
          <p>Sharpe measures average return relative to its variability. We use the mean daily spread divided by its sample standard deviation, multiplied by √252. The two summaries use every available trading day, including partial years. No additional cash rate is deducted. The split begins in January, so a publication-year split can include months before the paper appeared.</p>
          {study.id === 'industry' && <p>The cost example uses changes in target weights and ignores drift, borrowing fees and price impact. The <Link className={link} href="/replications">replication table</Link> spreads costs over time using average turnover and may use a different data release.</p>}
          <p>The same historical sample is available for every comparison. Choosing a date after seeing results makes the comparison exploratory. A future test would require freezing the rule before new data arrive.</p>
          <p>Compare the original study by <a className={link} href={`https://doi.org/${study.doi}`}>{study.paper}</a> with the
            {' '}<a className={link} href={`https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/Data_Library/${study.source}.html`}>Kenneth French data definitions</a>.
            {' '}<Link className={link} href={`/research/${study.guide}`}>Read the factor guide</Link>.</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
            {Object.keys(data.files).map(path => <a className={link} key={path} download href={`/${path}`}>{path.split('/').pop()}</a>)}
            <a className={link} download href="/research/snapshot.json">Annual statistics and SHA-256 hashes</a>
          </div>
        </div>
      </details>
    </div>
  )
}

export function StudyExplorer({ initial }: { initial?: string }) {
  const [study, setStudy] = useState<Study>(() => STUDIES.find(s => s.id === initial) ?? STUDIES[0])
  return (
    <section id="studies" aria-label="Compare factor studies" className="rounded-2xl border bg-card overflow-hidden shadow-sm scroll-mt-24">
      <div className="flex flex-wrap gap-1 p-2 border-b" role="group" aria-label="Choose a study">
        {STUDIES.map(s => <button key={s.id} aria-pressed={s.id === study.id} onClick={() => setStudy(s)}
          className="px-3 py-2 text-sm font-medium rounded-lg hover:bg-muted aria-pressed:bg-brand-navy aria-pressed:text-white">
          {s.title}
        </button>)}
      </div>
      <Experiment key={study.id} study={study} />
    </section>
  )
}
