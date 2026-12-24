'use client'

import { downloadFile } from './download'
import { useState } from 'react'
import { HASH, type Comparison } from '@/lib/timing-lab'

const field = 'mt-1.5 w-full min-w-0 rounded-lg border bg-card p-2.5 font-normal text-base'
const blank = { gap: '', date: '', explanation: '', limitation: '' }

export function TimingReport({ prediction, result }: { prediction: string; result: Comparison }) {
  const [answers, setAnswers] = useState(blank)
  const [checked, setChecked] = useState(false)
  const update = (key: keyof typeof blank, value: string) => {
    setChecked(false)
    setAnswers({ ...answers, [key]: value })
  }
  const difference = result.session - result.monthly
  const firstDay = result.days.find(d => d.monthly.signal === '2000-04-30')!.date
  const gapOK = /^[+-]?\d*\.?\d+$/.test(answers.gap.trim()) && Math.abs(Number(answers.gap) - difference) <= 0.0005
  const dateOK = answers.date === firstDay
  const report = [
    'ConvexPi | Lab exercise 2 | Industry timing v1',
    'Hypothesis: shifting a monthly row and trading the next session give identical daily returns.',
    'Prediction before running: ' + prediction,
    'Data: ff_12industry_daily.csv | SHA-256 ' + HASH,
    'Reproduce with timing.py and the matching CSV. Fixed ranking, no trading costs.',
    `Sample: ${result.days[0].date} to ${result.days.at(-1)!.date} | ${result.days.length} sessions`,
    `A: monthly shift, gross Sharpe ${result.monthly.toFixed(6)}`,
    `B: next trading session, gross Sharpe ${result.session.toFixed(6)}`,
    `Different returns: ${result.different} | Different holdings: ${result.changed}`,
    'My Sharpe change (B minus A): ' + answers.gap,
    'First day A uses the April 30 target: ' + answers.date,
    'Numerical check: ' + (dateOK && gapOK ? 'both match' : 'needs revision'),
    'My explanation: ' + answers.explanation.trim(),
    'Limitation and next test: ' + answers.limitation.trim(),
    'Instructor review required for reasoning and independent completion.',
  ].join('\n')

  return (
    <section className="mt-8" aria-labelledby="report">
      <h2 className="font-serif text-2xl sm:text-3xl" id="report">3. Explain the discrepancy</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Check your numbers, then download a report for your instructor. Your answers stay in this tab until
        you save the file. Reloading clears them.
      </p>
      <form className="space-y-4 mt-5 text-sm font-medium" onSubmit={event => { event.preventDefault(); setChecked(true) }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="min-w-0">Sharpe change (B − A), to three decimals
            <input className={field} required inputMode="decimal" autoComplete="off" value={answers.gap}
              onChange={e => update('gap', e.target.value)} />
          </label>
          <label className="min-w-0">First day A uses the April 30 target
            <input type="date" required className={field} value={answers.date}
              onChange={e => update('date', e.target.value)} />
          </label>
        </div>
        <label className="block">Did the equal-returns hypothesis hold? Explain which rule meets the timing requirement using
          the May 1 short positions.
          <textarea className={field} rows={3} required maxLength={1500} value={answers.explanation}
            onChange={e => update('explanation', e.target.value)} />
        </label>
        <label className="block">Name one limitation of this test and one change you would make to investigate it.
          <textarea className={field} rows={3} required maxLength={1500} value={answers.limitation}
            onChange={e => update('limitation', e.target.value)} />
        </label>
        <button className="rounded-lg bg-brand-navy px-5 py-3 text-white hover:bg-teal-900 disabled:opacity-50"
          disabled={!answers.explanation.trim() || !answers.limitation.trim()}>Check my numbers</button>
        <div role="status">
          {checked && <div className="mt-3 rounded-xl border p-4 bg-card space-y-2">
            {gapOK && dateOK ? <p>Both numbers match. Your instructor will review the explanation and limitation.</p> :
              <>
                {!gapOK && <p>Subtract A from B before rounding. Use the Sharpe values, not the daily percentages.</p>}
                {!dateOK && <p>Check A’s signal date on May 1, May 30 and May 31.</p>}
              </>}
            <button type="button" className="inline-block underline underline-offset-4 text-teal-800"
              onClick={() => downloadFile('industry-timing-v1.txt', report)}>Download {gapOK && dateOK ? 'report' : 'draft'} (TXT)</button>
          </div>}
        </div>
      </form>
    </section>
  )
}
