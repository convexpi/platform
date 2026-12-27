'use client'

import { AskResearch } from '@/components/forum/ask-research'
import { useSharedChoice } from '@/components/forum/use-shared-choice'
import { earningsPath, fits } from '@/lib/earnings-clock'

export function EarningsExperiment() {
  const [surpriseFirst, setSurpriseFirst] = useSharedChoice('surpriseFirst',true,[true,false])
  const [entry, setEntry] = useSharedChoice('entry',106,Array.from({length:57},(_,i)=>98+i/4))
  const path = earningsPath(surpriseFirst)
  const change = (105 / entry - 1) * 100
  const money = '$' + entry.toFixed(2)

  return <>
    <section className="border bg-card rounded-xl p-4 sm:p-7">
      <h2 className="font-serif text-3xl">Two ways to reach column 4</h2>
      <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
        Each column uses the same 817 observations. R² measures how much variation in
        market-adjusted return ranks the regression explains.</p>
      <fieldset className="mt-5 flex flex-wrap gap-2">
        <legend className="mb-2 text-sm font-medium">Which input do you add first?</legend>
        {['Earnings surprise', 'Rulebook'].map((name, i) =>
          <button key={name} type="button" aria-pressed={surpriseFirst === (i === 0)}
            onClick={() => setSurpriseFirst(i === 0)}
            className="text-sm px-3 py-2 border rounded-lg aria-pressed:bg-brand-navy aria-pressed:text-white">
            {name}
          </button>)}
      </fieldset>
      <div className="grid grid-cols-2 gap-2 sm:gap-3 mt-5">
        {fits.map(row => {
          const step = [1, path[0].to.column, 4].indexOf(row.column)
          return <div key={row.column} className={'rounded-lg p-3 sm:p-4 border ' +
            (step === -1 ? 'bg-secondary' : 'border-teal-700/50 bg-teal-50/60')}>
            <p className="text-xs font-medium">Col. {row.column} {step >= 0 && <span className="text-teal-800">· {['Start', 'Step 1', 'Step 2'][step]}</span>}</p>
            <p className="text-xs sm:text-sm mt-2">{row.rulebook ? 'Rulebook' : 'Baseline'}{row.surprise && ' + surprise'}</p>
            <p className="text-xl sm:text-3xl tabular-nums my-1 font-medium">{row.fit}%</p>
            <p className="text-xs text-muted-foreground">99% interval {row.interval}</p>
          </div>
        })}
      </div>
      <ol aria-live="polite" aria-atomic="true" className="text-sm mt-4 divide-y">
        {path.map(({ from, to, added }) => <li key={added} className="py-3 flex flex-wrap justify-between gap-1">
          <span>Columns {from.column} → {to.column} · Add {added}</span>
          <strong className="text-teal-800">+{(to.fit - from.fit).toFixed(1)} percentage points</strong>
        </li>)}
      </ol>
      <p className="text-sm leading-relaxed border-t pt-3">
        Both paths gain {(fits[3].fit - fits[0].fit).toFixed(1)} points in total. The rulebook adds 3.4 points on its own
        and 3.0 once the regression includes earnings surprise. Giving it credit for the full gain would count both changes.</p>
    </section>
    <section className="space-y-4 leading-7">
      <h2 className="font-serif text-3xl">How precise is the improvement?</h2>
      <p>The authors report 99% intervals from 1,000 bootstrap samples for each regression.
        Subtracting the endpoints would ignore how the estimates move together. To estimate
        uncertainty around a gain, refit both regressions on each shared resample and record the difference.</p>
      <h2 className="font-serif text-3xl pt-4">Now put the trade on the clock</h2>
      <p>In this fictional example the stock closes at $100 before the announcement and $105 afterward.
        Move the entry price to the first price available after the model responds. The closing prices stay fixed.</p>
      <div className="bg-brand-navy rounded-xl p-5 sm:p-7 text-white">
        <label htmlFor="entry" className="flex justify-between gap-3 text-sm font-medium">
          First available price <span>{money}</span>
        </label>
        <input id="entry" type="range" className="w-full h-9 accent-teal-300" min="98" max="112"
          step="0.25" value={entry} aria-valuetext={money} onChange={e => setEntry(Number(e.target.value))} />
        <div className="flex justify-between text-xs text-white/80"><span>$98</span><span>$112</span></div>
        <div aria-live="polite" className="grid grid-cols-2 gap-3 text-sm border-t border-white/30 pt-4 mt-5">
          <p>Close to close<strong className="block text-2xl sm:text-4xl mt-2">+5.00%</strong></p>
          <p>Entry to close<strong className="block text-2xl sm:text-4xl mt-2">{change > 0 ? '+' : ''}{change.toFixed(2)}%</strong></p>
        </div>
        <p className="text-sm mt-5">$105 ÷ {money} − 1 gives the return after entry.</p>
      </div>
      <p>These simple returns omit costs and the market adjustment. The break-even entry price is $105.
        A model could explain the day’s positive reaction even when the trade loses money.</p>
      <AskResearch label="Ask about this experiment" path="/research/earnings-clock"
        view={'/research/earnings-clock?surpriseFirst=' + surpriseFirst + '&entry=' + entry}
        suggestion="How do the model comparison and the timing of entry affect interpretation?"
        evidence={'Table 7 · R² changes in percentage points · ' + path.map(({ from, to, added }) =>
          added + ' +' + (to.fit - from.fit).toFixed(1)).join(', then ') +
          '\nFictional trade · Entry ' + money + ' · Close $105 · Return before costs ' + change.toFixed(2) + '%'}/>
      <a className="inline-block text-sm text-teal-800 underline underline-offset-4" download href="/research/earnings_clock.py">Download Python</a>
      <pre className="bg-secondary rounded-lg p-3 text-xs sm:text-sm overflow-auto">python3 earnings_clock.py --entry {entry.toFixed(2)}</pre>
    </section>
  </>
}
