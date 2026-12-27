'use client'

import { AskResearch } from '@/components/forum/ask-research'
import { useSharedChoice } from '@/components/forum/use-shared-choice'
import { reversalWeights, weightsCsv, windows, type WindowName } from '@/lib/reversal-timing'

export function Weights() {
  const [mode, setMode] = useSharedChoice<WindowName>('window','paper',Object.keys(windows) as WindowName[])
  const [lag, setLag] = useSharedChoice('lag',21,Array.from({length:41},(_,i)=>i+1))
  const { rows, start, length, total } = reversalWeights(mode)
  const selected = rows[lag - 1]
  const early = rows.slice(0, 5).reduce((sum, r) => sum + r.count, 0)
  const middle = rows.slice(15, 25).reduce((sum, r) => sum + r.count, 0)

  return <section aria-label="Monthly timing weights" className="rounded-xl border bg-card p-4 sm:p-7">
    <fieldset className="flex flex-wrap gap-2">
      <legend className="text-sm font-medium mb-3">Trading calendar</legend>
      {(Object.keys(windows) as WindowName[]).map(name =>
        <button key={name} type="button" aria-pressed={mode === name} onClick={() => setMode(name)}
          className="rounded-lg border px-3 py-2 text-sm aria-pressed:bg-brand-navy aria-pressed:text-white">
          {windows[name].label}
        </button>)}
    </fieldset>
    <p className="text-sm mt-4">Measure shocks on days 1–{length}. {mode === 'paper' && 'Skip day 21. '}
      Measure returns on days {start}–{start + 20}.</p>
    <div aria-hidden="true" className="flex gap-0.5 mt-3 mb-6">
      {Array.from({ length: start + 20 }, (_, i) => <span key={i} className={'h-3 flex-1 rounded-xs ' +
        (i < length ? 'bg-teal-700' : i < start - 1 ? 'bg-muted' : 'bg-brand-navy')} />)}
    </div>
    <h2 className="font-serif text-2xl">How many pairs fall at each lag?</h2>
    <div aria-hidden="true" className="flex items-end gap-px sm:gap-1 h-44 mt-3 border-b bg-linear-to-t from-secondary/50">
      {rows.map(r => <div key={r.lag} className="flex-1 flex flex-col justify-end h-full cursor-pointer"
        title={'Lag ' + r.lag + ' · ' + r.count + ' pairs'} onClick={() => setLag(r.lag)}>
        <div className={'rounded-t-xs ' + (r.lag === lag ? 'bg-orange-700' : 'bg-teal-700')}
          style={{ height: r.count / 21 * 100 + '%' }} />
      </div>)}
    </div>
    <input type="range" min="1" max="41" aria-label="Lag in trading days" value={lag}
      className="w-full h-8 accent-orange-700" onChange={e => setLag(Number(e.target.value))} />
    <div className="flex justify-between text-xs text-muted-foreground"><span>1 day</span><span>21 days</span><span>41 days</span></div>
    <div className="bg-secondary p-4 rounded-lg my-4 text-sm leading-relaxed" aria-live="polite" aria-atomic="true">
      <p className="font-medium text-base">Lag {lag} · {selected.count} of {total} pairs ({selected.share.toFixed(2)}%)</p>
      <p className="mt-1">{selected.count === 0 ? 'No holding day is this far from a formation day.' :
        <>Day {selected.first} pairs with day {selected.first + lag}.
          {selected.count > 1 && <> The last pair runs from day {selected.last} to day {selected.last + lag}.</>}</>}</p>
      <p className="mt-1">Coefficient weight = {selected.count} ÷ {length} = {selected.weight.toFixed(3)}</p>
    </div>
    <p className="text-sm leading-relaxed">The first five lags account for <strong>{(100 * early / total).toFixed(2)}%</strong> of pairs.
      Lags 16 through 25 account for <strong>{(100 * middle / total).toFixed(2)}%</strong>.</p>
    <div className="flex flex-wrap gap-4 text-sm mt-5 text-teal-800 underline underline-offset-4">
      <a href={'data:text/csv;charset=utf-8,' + encodeURIComponent(weightsCsv(rows))} download={'reversal-' + mode + '.csv'}>Download these weights (CSV)</a>
      <a href="/research/reversal_timing.py" download>Download Python</a>
    </div>
    <div className="mt-4">
      <AskResearch label="Ask about this lag" path="/research/reversal-timing" view={'/research/reversal-timing?window=' + mode + '&lag=' + lag}
        suggestion={'What does the weight at lag ' + lag + ' imply for the monthly reversal estimate?'}
        evidence={windows[mode].label + ' · Lag ' + lag + ' · ' + selected.count + ' of ' + total + ' pairs (' +
          selected.share.toFixed(2) + '%) · Coefficient weight ' + selected.weight.toFixed(3)}/>
    </div>
    <pre className="mt-3 text-xs overflow-auto rounded bg-secondary p-3">python3 reversal_timing.py --window {mode}</pre>
  </section>
}
