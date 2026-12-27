'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { cards, compare, defaultStart, firstYear, lastYear, lastMonth, minYearGap, selection, stamp, strategies, type Pair } from '@/lib/compare-returns'
import { compareLink, lessons, notes } from '@/lib/replication-notes'
import { Chart } from './chart'

const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i)
const input = 'block mt-1.5 bg-card border rounded-md px-2 py-2 w-full text-sm text-foreground font-normal'
const fmt = (v: number | null) => v == null ? '—' : v.toFixed(3)
const pct = (v: number) => (v * 100).toFixed(2) + '%'

export function Explorer({ initial }: { initial: Pair }) {
  const [pair, setPair] = useState(initial)
  const { a, b, start, end } = pair
  const lesson = lessons.find(l => (l.a === a && l.b === b) || (l.b === a && l.a === b))
  const first = defaultStart(a, b)
  const link = compareLink(a, b) + `&start=${start}&end=${end}`
  const result = useMemo(() => compare(pair), [pair])
  const { rows, rolling, csv, correlation, opposite } = result
  const gap = rows.reduce((best, r) => Math.abs(r.x - r.y) > Math.abs(best.x - best.y) ? r : best)
  const profit = [a, b].some(k => k === 'novy_marx_profitability' || k === 'fama_french_op_profitability')

  return <>
    <nav aria-label="Guided comparisons" className="flex gap-2 flex-wrap mb-4">
      {lessons.map(l => <button key={l.name} type="button" aria-pressed={lesson === l}
        onClick={() => setPair(selection({ a: l.a, b: l.b }))}
        className="rounded-full px-3 py-2 text-sm border bg-card hover:border-teal-800 aria-pressed:bg-brand-navy aria-pressed:text-white">
        {l.name}
      </button>)}
    </nav>
    <section className="rounded-xl border bg-card px-4 py-5 sm:p-7">
      <h2 className="text-2xl font-serif">{lesson?.title ?? 'How closely do these portfolios track one another?'}</h2>
      <div className="grid grid-cols-2 lg:grid-cols-[2fr_2fr_1fr_1fr] gap-3 mt-5 text-xs font-medium">
        {(['a', 'b'] as const).map(key => <label key={key} className="min-w-0 col-span-2 sm:col-span-1">
          Portfolio {key.toUpperCase()}
          <select className={input} value={pair[key]} onChange={e => setPair(selection({ a, b, [key]: e.target.value }))}>
            {strategies.map(id => <option key={id} value={id} disabled={id === pair[key === 'a' ? 'b' : 'a']}>{notes[id].label}</option>)}
          </select>
        </label>)}
        <label>From January
          <select value={start} className={input} onChange={e => setPair({ ...pair, start: Number(e.target.value) })}>
            {years.filter(y => y <= end - minYearGap).map(y => <option key={y}>{y}</option>)}
          </select>
        </label>
        <label>Through
          <select value={end} className={input} onChange={e => setPair({ ...pair, end: Number(e.target.value) })}>
            {years.filter(y => y >= start + minYearGap).map(y => <option value={y} key={y}>
              {y === lastYear ? lastMonth : y + '-12'}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-3 text-xs text-muted-foreground flex gap-2 flex-wrap items-baseline justify-between">
        <p>New pairs start in January {first}, the later publication year. The paper may have appeared later that year.</p>
        <button type="button" className="underline underline-offset-4" onClick={() => setPair(selection({ a, b }))}>Reset dates</button>
      </div>
      {start < first && <p className="text-sm mt-3 text-amber-900">This window includes years before at least one paper appeared.</p>}
      <div aria-live="polite" aria-atomic="true" className="mt-5">
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-t">
          {[
            ['A · Gross Sharpe', fmt(result.a)], ['B · Gross Sharpe', fmt(result.b)],
            ['Correlation', fmt(correlation)], ['Opposite signs', opposite + ' / ' + rows.length],
          ].map(([label, value]) => <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-2xl sm:text-3xl tabular-nums font-medium mt-1">{value}</dd>
          </div>)}
        </dl>
        <p className="text-sm leading-relaxed rounded-lg bg-secondary/60 px-4 py-3">
          Across {rows.length} months from {rows[0].month} to {rows.at(-1)!.month}, the largest gap came in <strong>{gap.month}</strong>.
          {' '}A returned {pct(gap.x)} and B returned {pct(gap.y)}, a difference of {(Math.abs(gap.x - gap.y) * 100).toFixed(2)} percentage points.
        </p>
      </div>
      <Chart key={link} view={link} points={rolling} left={notes[a].label} right={notes[b].label}
        summary={rows[0].month + ' to ' + rows.at(-1)!.month + ' · Correlation ' + fmt(correlation) +
          ' · Opposite signs in ' + opposite + ' of ' + rows.length + ' months'}/>
      <div className="flex flex-wrap gap-4 items-center mt-5 text-sm">
        <a className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-navy text-white" download="comparison.csv"
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)}><Download size={16} /> Monthly CSV</a>
        <a className="underline underline-offset-4" href="/research/compare.py" download>Python check</a>
        <Link className="underline underline-offset-4" href={link} scroll={false}>Link to this comparison</Link>
      </div>
    </section>
    <section className="mt-8">
      <h2 className="font-serif text-3xl">What are we comparing?</h2>
      <div className="grid sm:grid-cols-2 gap-5 mt-4">
        {[a, b].map((id, i) => <div key={id} className="border-t pt-3">
          <h3 className="font-medium">{i === 0 ? 'A' : 'B'} · {notes[id].label}</h3>
          <p className="text-sm text-muted-foreground leading-relaxed mt-2">{notes[id].method}</p>
          <Link href={'/replications/' + id} className="inline-block text-sm underline underline-offset-4 mt-2">
            {cards.get(id)!.pub_year} paper, inputs and code →
          </Link>
        </div>)}
      </div>
      <div className="mt-5 pl-4 border-l-2 border-teal-700 text-sm leading-relaxed">
        <h3 className="font-medium mb-1">Try a second window</h3>
        <p>{lesson?.prompt ?? 'Choose a new start year before looking at the results. Which changes more, the two Sharpes or the correlation? Explain one difference in how the portfolios are formed.'}</p>
        {profit && <p className="mt-2">
          <a className="underline" href="https://www.nber.org/papers/w15940">Novy-Marx</a> measures gross profits relative to assets.
          The <a className="underline" href="https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/Data_Library/f-f_5_factors_2x3.html">size-controlled RMW spread</a> and
          the <a className="underline" href="https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/Data_Library/det_port_form_op.html">quintile sort</a> here
          both use operating profitability. Testing the original accounting signal requires different inputs.
        </p>}
        {lesson?.guide && <Link href={'/research/' + lesson.guide} className="mt-2 inline-block underline underline-offset-4">Read the factor guide →</Link>}
      </div>
    </section>
    <section className="mt-8 border-t pt-5 text-sm leading-relaxed space-y-3">
      <h2 className="font-serif text-2xl">Check the calculation</h2>
      <p>Save both downloads in one folder and run <code>python compare.py</code> with Python 3.10 or later.
        The script reads the selected decimal returns offline. Find {gap.month} in the CSV and check the gap before rounding.</p>
      <p>Each Sharpe uses the monthly mean divided by the sample standard deviation, multiplied by √12.
        Correlation measures how the two monthly series move around their respective means. Opposite signs count
        only months with one positive and one negative return. A zero return counts toward the total only.</p>
      <p>These are gross spreads before costs. Daily spreads compound within each month. Monthly spreads enter directly.
        The <Link className="underline" href="/replications">replication table</Link> uses each strategy’s original frequency and split,
        so its Sharpe can differ. The rolling windows overlap. Repeatedly changing dates makes this an exploratory exercise.</p>
      <p className="text-muted-foreground">Fixed sample · {firstYear}-01 to {lastMonth} · Calculated {stamp} UTC.
        The {strategies.length} reconstructions use cached Kenneth French portfolios. Six live-price strategies have separate histories.
        {' '}<a className="underline" href="/research/comparison.json" download>Monthly panel</a> · <a className="underline" href="/research/replications.json" download>Source dates and hashes</a>
      </p>
    </section>
  </>
}
