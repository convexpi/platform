'use client'

import { AskResearch } from '@/components/forum/ask-research'
import { useSharedChoice } from '@/components/forum/use-shared-choice'
import { sensitivity, type Year } from '@/lib/replication-sensitivity'

const fmt = (x: number | null) => x === null ? '—' : x.toFixed(3)
const pct = (x: number) => (x * 100).toFixed(1) + '%'

export function YearTest({ years, periods, name, end, source }: {
  years: Year[]; periods: number; name: string; end: string; source?: string
}) {
  const { full, trials, largest, low, high } = sensitivity(years, periods)
  const path = source ?? '/replications/' + name
  const [omitted, setOmitted] = useSharedChoice('omit', largest.year, years.map(y=>y.year))
  const active = trials.find(t => t.year === omitted)!
  const partial = end.slice(5, 7) !== '12' || (periods === 252 && Number(end.slice(8)) < 28)
  const label = (year: number) => String(year) + (partial && year === years.at(-1)!.year ? ' (partial)' : '')
  const top = Math.max(0, ...years.map(r => r.compounded))
  const bottom = Math.min(0, ...years.map(r => r.compounded))
  const span = top - bottom || 1
  const zero = top / span * 100
  const csv = ['year,observations,compounded_gross_return,sharpe_excluding_year,partial_final_year',
    ...trials.map(t => [t.year, t.observations, t.compounded, t.score, partial && t.year === years.at(-1)!.year].join(','))]
    .join('\r\n') + '\r\n'
  return <section id="robustness" aria-labelledby="robust-title" className="bg-card border rounded-xl p-5 sm:p-7 scroll-mt-24">
    <div className="flex flex-wrap justify-between items-center gap-4">
      <div>
        <p className="text-xs tracking-[0.16em] font-semibold text-teal-800 uppercase">Robustness test</p>
        <h2 className="font-serif text-3xl sm:text-4xl mt-2" id="robust-title">Does one year drive the result?</h2>
      </div>
      <label className="text-xs font-medium">Omit one year
        <select className="block mt-1 text-sm bg-card rounded-md border px-3 py-2 min-w-40" value={omitted}
          onChange={e => setOmitted(Number(e.target.value))}>
          {trials.map(y => <option value={y.year} key={y.year}>{label(y.year)}</option>)}
        </select>
      </label>
    </div>
    <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
      Each bar compounds the gross returns recorded that year. Choose a bar to remove its observations
      and recalculate Sharpe from the remaining {periods === 252 ? 'daily' : 'monthly'} returns.
    </p>
    <figure className="mt-6">
      <div className="flex gap-1 items-stretch h-40 sm:h-52">
        <div className="relative w-12 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
          <span className="absolute right-1 -top-2">{pct(top)}</span>
          {zero > 13 && zero < 87 && <span style={{ top: zero + '%' }} className="absolute right-1 -translate-y-1/2">0%</span>}
          <span className="absolute right-1 -bottom-2">{pct(bottom)}</span>
        </div>
        <div className="relative flex flex-1 border-y border-dashed">
          <div className="absolute h-px bg-slate-400 w-full" style={{ top: zero + '%' }} />
          {years.map(y => <button type="button" key={y.year} aria-pressed={y.year === omitted}
            onClick={() => setOmitted(y.year)} aria-label={`Omit ${label(y.year)}, return ${pct(y.compounded)}`}
            title={`${label(y.year)} · ${pct(y.compounded)}`}
            className="relative flex-1 min-w-0 hover:bg-slate-100 aria-pressed:bg-amber-100/70 focus-visible:z-10">
            <span className={`absolute inset-x-[12%] min-h-px ${y.year === omitted ? 'bg-brand-navy' : y.compounded < 0 ? 'bg-[#b85734]' : 'bg-teal-700'}`}
              style={{ top: (top - Math.max(y.compounded, 0)) / span * 100 + '%', height: Math.abs(y.compounded) / span * 100 + '%' }} />
          </button>)}
        </div>
      </div>
      <div className="flex justify-between ml-14 mt-3 text-xs tabular-nums text-muted-foreground">
        <span>{years[0].year}</span><span>{years[Math.floor(years.length / 2)].year}</span><span>{label(years.at(-1)!.year)}</span>
      </div>
      <figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <span><span className="text-teal-700">■</span> Gain</span><span><span className="text-[#b85734]">■</span> Loss</span>
        <span><span className="text-brand-navy">■</span> Omitted year</span>
        {partial && <span>Final year through {end}</span>}
      </figcaption>
    </figure>
    <div aria-live="polite" className="my-5 grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums p-4 rounded-lg bg-secondary/60">
      {[[omitted + ' return', pct(active.compounded)], ['Full Sharpe', fmt(full.score)], ['Without ' + omitted, fmt(active.score)],
        ['Observations left', active.count.toLocaleString('en-US')]].map(([title, value]) =>
        <div key={title}><p className="text-xs text-muted-foreground">{title}</p><p className="mt-1 text-2xl font-medium">{value}</p></div>)}
    </div>
    <p className="text-sm leading-relaxed">
      Removing {largest.year} changes Sharpe the most. Across all omissions, Sharpe ranges from <strong>{fmt(low)}</strong> to <strong>{fmt(high)}</strong>.
      {' '}{low < 0 && high > 0 ? 'The sign depends on which year you leave out.' : 'No single omission reverses the sign.'}
      {' '}This range measures sensitivity to the chosen years. It gives no probability for a future result.
    </p>
    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium underline underline-offset-4">
      <button type="button" onClick={() => setOmitted(years[0].year)}>Start the next January</button>
      <button type="button" onClick={() => setOmitted(largest.year)}>Largest change</button>
      <a download={name + '-years.csv'} href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)}>Annual CSV</a>
    </div>
    <div className="mt-4">
      <AskResearch label="Ask about this year" path={path} view={path + '?omit=' + omitted + '#robustness'}
        suggestion={'How sensitive is this result to including ' + omitted + '?'}
        evidence={'Omit ' + label(omitted) + ' · Gross return ' + pct(active.compounded) +
          '\nAnnualized gross Sharpe ' + fmt(full.score) + ' with all years, ' + fmt(active.score) + ' without ' + omitted +
          '\n' + active.count + (periods === 252 ? ' daily' : ' monthly') + ' returns left · Sample through ' + end}/>
    </div>
    <details className="mt-5 border-t pt-4 text-sm">
      <summary className="cursor-pointer font-medium">All yearly results and calculation</summary>
      <p className="my-3 text-muted-foreground">Divide the mean gross return by its sample standard deviation and multiply by √{periods}.
        Each omitted year removes its actual observation count. Other portfolio weights remain fixed.</p>
      <div tabIndex={0} className="overflow-auto max-h-72">
        <table className="text-xs tabular-nums text-right w-full">
          <thead className="sticky top-0 bg-secondary"><tr><th className="text-left py-2">Year</th><th>Count</th><th>Gross return</th><th>Sharpe without year</th></tr></thead>
          <tbody>{trials.map(t => <tr className="border-b" key={t.year}>
            <th scope="row" className="py-2 text-left font-normal">{label(t.year)}</th>
            <td>{t.observations}</td><td>{pct(t.compounded)}</td><td>{fmt(t.score)}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </details>
  </section>
}
