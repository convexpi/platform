'use client'

import { AskResearch } from '@/components/forum/ask-research'
import { useState } from 'react'
import Link from 'next/link'
import { notes } from '@/lib/replication-notes'
import { horizons, publicationCsv, publicationInputs, publicationLink, publicationStudy, type PublicationOptions } from '@/lib/publication'
import { downloadFile } from '../timing/download'

const signed = (n: number) => (n > 0 ? '+' : '') + n.toFixed(3)
const action = 'underline underline-offset-4 text-teal-800 font-medium cursor-pointer'

export function PublicationExplorer({ initial }: { initial: PublicationOptions }) {
  const [options, setOptions] = useState(initial)
  const { years, fixed } = options
  const { rows, excluded, lower, median, positive, lowerPositive } = publicationStudy(options)
  const scale = Math.max(1, ...rows.map(r => Math.abs(r.change)))
  const command = 'python3 publication.py --years ' + years + (fixed ? ' --fixed' : '')
  return <>
    <section className="bg-brand-navy text-white rounded-xl p-5 sm:p-7" aria-label="Publication comparison">
      <fieldset className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <legend className="text-sm mb-3 font-medium">Years on each side of the paper</legend>
        {horizons.map(n => {
          const result = publicationStudy({ years: n, fixed })
          return <button type="button" key={n} aria-pressed={years === n} onClick={() => setOptions({ years: n, fixed })}
            className="rounded-lg border border-white/40 hover:border-white text-left p-3 sm:px-4 aria-pressed:bg-white aria-pressed:text-brand-navy">
            <span className="block text-lg font-semibold">{n} years</span>
            <span className="text-xs">{result.lower} of {result.rows.length} lower</span>
          </button>
        })}
      </fieldset>
      <label className="flex items-start gap-3 text-sm my-5 cursor-pointer">
        <input type="checkbox" className="size-5 shrink-0 accent-teal-300" checked={fixed}
          onChange={e => setOptions({ years, fixed: e.target.checked })} />
        Keep the same strategies at every horizon
      </label>
      <div className="border-t border-white/30 pt-5" aria-live="polite" aria-atomic="true">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {[
            ['Lower Sharpe', lower + ' of ' + rows.length],
            ['Positive afterward', positive + ' of ' + rows.length],
            ['Median change', median === null ? '—' : signed(median)],
          ].map(([label, value]) => <div key={label}>
            <dt className="text-xs text-white/85">{label}</dt>
            <dd className="font-serif text-3xl sm:text-4xl mt-1 tabular-nums">{value}</dd>
          </div>)}
        </dl>
        <p className="mt-4 text-sm leading-relaxed">
          {lowerPositive} of the {lower} strategies with a lower Sharpe still had a positive average return in the following {years} years.
        </p>
      </div>
    </section>

    <div className="mt-4">
      <AskResearch label="Ask about this comparison" path="/research/publication" view={publicationLink(options)}
        suggestion={'What explains the change in Sharpe over these ' + years + '-year windows?'}
        evidence={years + ' years before and after publication · Publication year excluded · ' +
          (fixed ? 'Same strategies at every horizon' : 'All eligible strategies at this horizon') +
          '\nLower gross Sharpe for ' + lower + ' of ' + rows.length + ' strategies · Median change ' +
          (median === null ? 'unavailable' : signed(median)) + ' · ' + positive + ' had a positive average return afterward'}/>
    </div>
    <section className="mt-8" aria-labelledby="changes">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="changes" className="font-serif text-3xl">Change in annualized gross Sharpe</h2>
        <Link className={action + ' text-sm'} href={publicationLink(options)} scroll={false}>Link to this view</Link>
      </div>
      <p className="mt-2 mb-4 text-sm text-muted-foreground">Each side uses {years * 12} months. Select a strategy to inspect the portfolio and its source data.</p>
      <div className="hidden md:grid grid-cols-[2fr_1fr_1fr_2fr_0.7fr] gap-5 py-3 border-t text-xs text-muted-foreground">
        <span>Strategy · publication year</span><span className="text-right">Before</span><span className="text-right">After</span>
        <span className="flex justify-between"><span>Lower</span><span>0</span><span>Higher</span></span><span className="text-right">Change</span>
      </div>
      <ul className="divide-y border-y">
        {rows.map(({ id, year, before, after, change }) => <li key={id} id={id}
          className="grid items-center grid-cols-2 md:grid-cols-[2fr_1fr_1fr_2fr_0.7fr] gap-2 md:gap-5 py-3 text-sm tabular-nums scroll-mt-24 target:bg-teal-50">
          <div className="col-span-2 md:col-span-1">
            <Link href={'/replications/' + id} className={action}>{notes[id].label}</Link>
            <span className="text-xs text-muted-foreground"> · {year}</span>
          </div>
          {[[before, year - years, year - 1], [after, year + 1, year + years]].map(([value, start, end], i) =>
            <div key={start} className="md:text-right">
              <span className="md:sr-only">{i ? 'After' : 'Before'} </span>{value.toFixed(3)}
              <span className="block text-xs text-muted-foreground">{start}–{end}</span>
            </div>)}
          <div className="col-span-2 md:col-span-1 md:contents flex items-center gap-4">
            <div aria-hidden="true" className="relative h-4 flex-1 bg-secondary rounded-sm">
              <div className="absolute left-1/2 border-l border-slate-500 h-full" />
              <div className={'absolute top-0 h-full ' + (change < 0 ? 'right-1/2 bg-orange-700' : 'left-1/2 bg-teal-700')}
                style={{ width: Math.abs(change) / scale * 50 + '%' }} />
            </div>
            <span className="text-right min-w-14 font-semibold"><span className="sr-only">Change </span>{signed(change)}</span>
          </div>
        </li>)}
      </ul>
      {excluded.length > 0 && <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium">Why {excluded.length} strategies are missing</summary>
        <p className="mt-3 leading-6">{fixed ? 'The fixed group requires complete data at all four horizons.' :
          'Both periods must cover ' + years + ' full years.'} Only windows with nonzero volatility count.
          The longest available option for each excluded paper appears below.</p>
        <ul className="grid sm:grid-cols-2 gap-2 mt-3">{excluded.map(({ id, year, longest }) =>
          <li key={id}><Link href={'/replications/' + id} className={action}>{notes[id].label}</Link> ({year}) · {longest ? longest + ' years' : 'none'}</li>)}</ul>
      </details>}
    </section>

    <section className="border-y py-6 mt-8 space-y-4 text-sm">
      <h2 className="font-serif text-3xl">Reproduce this comparison</h2>
      <div className="flex flex-wrap gap-4 items-center">
        <button type="button" className="bg-brand-navy text-white py-2.5 px-4 rounded-lg"
          onClick={() => downloadFile('publication-results.csv', publicationCsv(options))}>Download results (CSV)</button>
        <button type="button" className={action}
          onClick={() => downloadFile('publication-inputs.csv', publicationInputs())}>Monthly inputs (CSV)</button>
        <a className={action} download href="/research/publication.py">Python check</a>
      </div>
      <p>Save the monthly inputs and script together. Run the command in that folder with Python 3.10 or later.
        Compare the output with the results CSV. No internet connection is needed.</p>
      <pre className="bg-secondary rounded-lg p-3 text-xs sm:text-sm whitespace-pre-wrap"><code>{command}</code></pre>
    </section>
  </>
}
