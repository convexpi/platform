'use client'

import { AskResearch } from '@/components/forum/ask-research'
import { useSharedChoice } from '@/components/forum/use-shared-choice'
import { fits } from '@/lib/earnings-clock'

const number = (n: number) => Number(n.toFixed(1)).toString()
const panel = 'rounded-xl border bg-card p-5 sm:p-7'
const instruction = 'mt-4 text-sm leading-relaxed text-muted-foreground'

export function DiscoveryBound({source}: {source?: string}) {
  const [passing, setPassing] = useSharedChoice('passing',20,Array.from({length:46},(_,i)=>i+5))
  const bound = Math.min(100, 100 * 5 / passing)
  return <section className={panel} aria-labelledby="discovery-title">
    <h2 id="discovery-title" className="font-serif text-3xl">Change the success rate</h2>
    <p className={instruction}>A hypothetical search of 1,000 signals uses a 5% significance threshold.</p>
    <label className="mt-5 flex justify-between gap-3 font-medium text-sm" htmlFor="passing">Share passing the test <span>{passing}%</span></label>
    <input id="passing" type="range" min={5} max={50} value={passing} aria-valuetext={passing + '%'}
      onChange={e => setPassing(Number(e.target.value))} className="w-full accent-teal-800 h-9" />
    <div className="flex justify-between text-xs text-muted-foreground"><span>5%</span><span>50%</span></div>
    <div className="flex flex-wrap gap-3 my-4 text-sm">
      {[5, 20, 23].map(n => <button key={n} onClick={() => setPassing(n)} aria-pressed={passing === n}
        className="px-3 py-2 border rounded-md aria-pressed:bg-brand-navy aria-pressed:text-white">{n}% pass</button>)}
    </div>
    <div aria-live="polite" className="border-t pt-4">
      <p className="text-sm">Estimated upper bound on the false discovery rate</p>
      <p className="mt-1 text-2xl tabular-nums">50 ÷ {passing * 10} ≈ <strong className="text-teal-800">{number(bound)}%</strong></p>
      <div className="mt-3 h-3 bg-secondary rounded-sm" aria-hidden="true">
        <div className="h-full rounded-sm bg-teal-700" style={{ width: bound + '%' }} />
      </div>
    </div>
    <p className={instruction}>The 50 is the expected number of hits if every signal were null. The bar shows a statistical bound. It cannot identify which signals are false.</p>
    {source && <div className="mt-4"><AskResearch path={source} label="Ask about this bound" view={source + '?passing=' + passing + '#discovery-title'}
      suggestion="How does the success rate affect the false discovery bound?"
      evidence={'Hypothetical search · 1,000 signals · 5% threshold · ' + passing + '% pass · Upper bound ' + number(bound) + '%'}/></div>}
  </section>
}

export function ReversalClock({source}: {source?: string}) {
  const [size, setSize] = useSharedChoice('size',100,Array.from({length:20},(_,i)=>(i+1)*10))
  return <section aria-labelledby="clock-title" className={panel}>
    <h2 id="clock-title" className="font-serif text-3xl">How much happens on day one?</h2>
    <p className={instruction}>Give both paths the same eventual reversal in absolute terms. One basis point is 0.01 percentage points.</p>
    <label htmlFor="size" className="mt-5 flex justify-between gap-3 text-sm font-medium">
      Assumed total reversal <span className="shrink-0">{size} bp</span>
    </label>
    <input type="range" min={10} max={200} step={10} id="size" value={size} aria-valuetext={size + ' basis points'}
      className="w-full h-9 accent-teal-800" onChange={e => setSize(Number(e.target.value))} />
    <div aria-live="polite">
      {([['Negative shock', 29], ['Positive shock', 4]] as const).map(([label, share]) =>
        <div key={label} className="my-4">
          <p className="flex justify-between gap-2 text-sm"><span>{label}</span>
            <strong>{share}% · {share === 29 ? '+' : '−'}{number(share * size / 100)} bp</strong>
          </p>
          <div className="h-4 bg-secondary mt-2" aria-hidden="true">
            <div className={share === 29 ? 'h-full bg-teal-700' : 'h-full bg-orange-700'} style={{ width: share + '%' }} />
          </div>
        </div>)}
    </div>
    <p className={instruction}>The authors report the first-day shares. The basis point amounts are illustrations. The pale part of each bar is the share still to come.</p>
    {source && <div className="mt-4"><AskResearch path={source} label="Ask about this reversal" view={source + '?size=' + size + '#clock-title'}
      suggestion="Why does the first-day share differ by the sign of the shock?"
      evidence={'Illustration · Total reversal ' + size + ' bp · First day after negative shock +' + number(.29*size) +
        ' bp · After positive shock −' + number(.04*size) + ' bp'}/></div>}
  </section>
}

export function EarningsFit({source}: {source?: string}) {
  const [surprise, setSurprise] = useSharedChoice('surprise',true,[true,false])
  // Table 7, columns 1 and 3 or 2 and 4. Keep the control identical across the pair.
  const [base, rules] = fits.filter(row => row.surprise === surprise).map(row => row.fit)
  return <section aria-labelledby="earnings-title" className={panel}>
    <h2 id="earnings-title" className="font-serif text-3xl">Compare the same inputs</h2>
    <p className={instruction}>Share of variation in market-adjusted return ranks explained by each regression (R²).</p>
    <label className="flex items-center gap-3 mt-4 text-sm font-medium cursor-pointer py-2">
      <input type="checkbox" checked={surprise} onChange={e => setSurprise(e.target.checked)} className="size-5 accent-teal-800 shrink-0" />
      Include earnings surprise in both regressions
    </label>
    <div aria-live="polite">
      {([['Baseline', base], ['With rulebook', rules]] as const).map(([label, fit]) => <div key={label} className="mt-4">
        <p className="text-sm flex justify-between"><span>{label}</span><strong>{fit}%</strong></p>
        <div aria-hidden="true" className="h-4 bg-secondary mt-2">
          <div className={label === 'Baseline' ? 'bg-slate-500 h-full' : 'bg-teal-700 h-full'} style={{ width: fit / 20 * 100 + '%' }} />
        </div>
      </div>)}
      <div className="mt-1 flex justify-between text-xs text-muted-foreground"><span>0%</span><span>10%</span><span>20%</span></div>
      <p className="mt-5 text-base font-medium">Gain of {(rules - base).toFixed(1)} percentage points</p>
      <p className={instruction}>Koijen and Levy, Table 7, columns {surprise ? '2 and 4' : '1 and 3'}. Both regressions use the same 817 observations.</p>
    </div>
    {source && <div className="mt-4"><AskResearch path={source} label="Ask about this regression" view={source + '?surprise=' + surprise + '#earnings-title'}
      suggestion="What does the rulebook add to these regressions?"
      evidence={'Table 7 · ' + (surprise ? 'With earnings surprise' : 'Without earnings surprise') +
        ' · R² from ' + base + '% to ' + rules + '% · 817 observations'}/></div>}
  </section>
}
