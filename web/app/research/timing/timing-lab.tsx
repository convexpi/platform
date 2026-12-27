'use client'

import { AskResearch } from '@/components/forum/ask-research'
import { useSharedChoice } from '@/components/forum/use-shared-choice'
import { downloadFile } from './download'
import { useState } from 'react'
import { dailyCsv, runComparison, type Comparison } from '@/lib/timing-lab'
import { TimingReport } from './timing-report'

const action = 'inline-flex items-center justify-center rounded-lg bg-brand-navy px-5 py-3 text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-50'
const labels = { monthly: 'A · Shift one monthly row', session: 'B · Next trading session' }
const dates = [
  ['2000-04-28', 'Apr 28'], ['2000-05-01', 'May 1'], ['2000-05-30', 'May 30'],
  ['2000-05-31', 'May 31'], ['2000-06-01', 'Jun 1'],
]

function Evidence({ result }: { result: Comparison }) {
  const [selected, select] = useSharedChoice('session','2000-05-01',dates.map(([d])=>d))
  const day = result.days.find(d => d.date === selected)!
  return (
    <section className="mt-8" aria-labelledby="compare">
      <h2 className="font-serif text-2xl sm:text-3xl" id="compare">2. Follow the April portfolio</h2>
      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
        April 30, 2000 fell on a Sunday. Inspect the sessions around it. When does each rule first hold
        the portfolio dated April 30? Which industry changes on the short side?
      </p>
      <div className="mt-4 flex gap-1.5 flex-wrap" role="group" aria-label="Trading session in 2000">
        {dates.map(([date, text]) => (
          <button key={date} aria-pressed={selected === date} onClick={() => select(date)}
            className="grow rounded-lg border px-2 py-2.5 text-sm font-medium bg-card aria-pressed:bg-brand-navy aria-pressed:text-white">
            {text}
          </button>
        ))}
      </div>
      <div className="my-4 grid gap-3 sm:grid-cols-2" aria-live="polite" aria-atomic="true">
        {(['monthly', 'session'] as const).map(key => (
          <div key={key} className="rounded-xl border bg-card p-4 sm:p-5">
            <h3 className="font-semibold">{labels[key]}</h3>
            <p className="text-xs text-muted-foreground mt-1">{day.date} · daily return</p>
            <p className="mt-1 font-serif text-3xl tabular-nums">{(day[key].value * 100).toFixed(4)}%</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 mt-3 text-sm">
              <dt className="text-muted-foreground">Signal date</dt><dd className="font-medium">{day[key].signal}</dd>
              <dt className="text-muted-foreground">Shorts</dt><dd>{day[key].shorts}</dd>
            </dl>
          </div>
        ))}
      </div>
      <div className="rounded-xl border bg-secondary/30 p-4 sm:p-5">
        <h3 className="text-sm font-semibold">Gross Sharpe · {result.days[0].date} to {result.days.at(-1)!.date}</h3>
        <div className="my-4 space-y-3 text-sm">
          {(['monthly', 'session'] as const).map(key => (
            <div key={key} className="grid grid-cols-[6.5rem_1fr_4.5rem] gap-3 items-center">
              <span>{key === 'monthly' ? 'A · Monthly' : 'B · Session'}</span>
              <div className="rounded-sm h-3 bg-muted" aria-hidden>
                <div className={key === 'monthly' ? 'h-full rounded-sm bg-slate-500' : 'h-full rounded-sm bg-teal-700'}
                  style={{ width: result[key] / Math.max(result.monthly, result.session) * 100 + '%' }} />
              </div>
              <span className="font-mono text-right">{result[key].toFixed(6)}</span>
            </div>
          ))}
        </div>
        <p className="text-sm leading-relaxed">
          Across {result.days.length.toLocaleString('en-US')} sessions, holdings differed on{' '}
          <strong>{result.changed.toLocaleString('en-US')}</strong> days and returns differed on{' '}
          <strong>{result.different.toLocaleString('en-US')}</strong> days.
        </p>
        <button className="inline-block mt-2 text-sm underline underline-offset-4"
          onClick={() => downloadFile('industry-timing-v1.csv', dailyCsv(result))}>
          Download daily comparisons (CSV)
        </button>
      </div>
      <div className="mt-4">
        <AskResearch label="Ask about this session" path="/research/timing" view={'/research/timing?session=' + day.date}
          suggestion={'How does the trading rule affect the portfolio on ' + day.date + '?'}
          evidence={'Run both rules and inspect ' + day.date + '.\n' + (['monthly','session'] as const).map(key =>
            labels[key] + ' · Signal ' + day[key].signal + ' · Daily return ' + (day[key].value * 100).toFixed(4) + '%').join('\n')}/>
      </div>
    </section>
  )
}

export function TimingLab() {
  const [prediction, predict] = useState('')
  const [result, setResult] = useState<Comparison>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  async function run() {
    setBusy(true)
    setError(false)
    try {
      setResult(await runComparison())
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <section className="mt-7 rounded-xl border bg-card p-5 sm:p-6">
        <h2 className="font-serif text-2xl">1. Predict the result</h2>
        <p className="mt-2 text-sm leading-relaxed">The trading rule says to use the new portfolio on the first trading day
          after each month-end. Keep the 12 industries, ranking, dates and zero costs fixed.</p>
        <div className="grid sm:grid-cols-2 gap-4 my-5 text-sm leading-relaxed">
          <div className="border-l-2 border-slate-500 pl-4">
            <h3 className="font-semibold">{labels.monthly}</h3>
            <p className="text-muted-foreground">Move each target to the next calendar month-end. Carry the latest available row forward to trading dates.</p>
          </div>
          <div className="border-l-2 border-teal-700 pl-4">
            <h3 className="font-semibold">{labels.session}</h3>
            <p className="text-muted-foreground">For each trading day, use the most recent target dated strictly before that day.</p>
          </div>
        </div>
        {result ? <p className="text-sm" role="status">Your prediction was <strong>{prediction.toLowerCase()}</strong>. Both runs finished.</p> : (
          <>
            <fieldset disabled={busy}>
              <legend className="text-sm font-semibold">Will every daily return match?</legend>
              <div className="flex flex-wrap gap-x-6 gap-y-2 my-3 text-sm">
                {['Yes, all match', 'No, some differ'].map(option => (
                  <label key={option} className="inline-flex items-center gap-2 cursor-pointer min-h-11">
                    <input type="radio" name="prediction" value={option} className="size-4 accent-teal-800" checked={prediction === option}
                      onChange={() => predict(option)} />{option}
                  </label>
                ))}
              </div>
            </fieldset>
            <button disabled={!prediction || busy} onClick={run} className={action}>
              {busy ? 'Checking data and calculating…' : 'Run both rules'}
            </button>
            {error && <p role="alert" className="mt-3 text-sm">Could not load and verify the April 2026 file.
              Retry the run or use the Python instructions below.</p>}
          </>
        )}
      </section>
      {result && <><Evidence result={result} /><TimingReport result={result} prediction={prediction} /></>}
    </>
  )
}
