'use client'

import { AskResearch } from '@/components/forum/ask-research'
import { useSharedChoice } from '@/components/forum/use-shared-choice'
import { rows } from '@/public/research/chen-table1.json'

export function Bounds() {
  const [printed, setPrinted] = useSharedChoice('printed', false, [true,false])
  const results = rows.map(row => {
    const input = printed ? row.printed : row.workbook
    const share = row.panel === 'A' ? input / 100 : Math.exp(-2 / (input - 2))
    const bound = Math.min(100, 5 / share)
    return { ...row, input, bound, match: Math.round(bound) === row.target }
  })
  const matches = results.filter(r => r.match).length
  const last = results[results.length - 1]

  return <section aria-label="Recalculate Table 1" className="mt-8">
    <div className="bg-brand-navy text-white rounded-xl px-5 py-6 sm:px-8">
      <fieldset className="flex flex-wrap items-center gap-2">
        <legend className="text-sm mb-3">Choose the inputs for all nine rows</legend>
        {['Workbook', 'Printed table'].map((name, i) =>
          <button type="button" key={name} aria-pressed={printed === (i === 1)} onClick={() => setPrinted(i === 1)}
            className="px-4 py-2 text-sm font-medium border border-white/50 rounded-full aria-pressed:bg-white aria-pressed:text-brand-navy">
            {name}
          </button>)}
      </fieldset>
      <div aria-live="polite" aria-atomic="true" className="mt-5 border-t border-white/25 pt-5 sm:grid sm:grid-cols-[1fr_2fr] sm:gap-6">
        <p className="text-sm"><strong className="font-serif text-5xl block mb-1 font-normal">{matches} of {results.length}</strong>bounds match Table 1</p>
        <p className="mt-4 sm:mt-0 leading-relaxed">
          In the last row, a mean of <strong>{last.input}</strong> gives a bound of <strong>{last.bound.toFixed(3)}%</strong>.
          Rounding to the nearest whole percent gives {Math.round(last.bound)}%. The paper reports {last.target}%.
          {' '}{printed ? 'All three differences come from rounding the inputs.' : 'Switch to the printed inputs to see what changes.'}
        </p>
      </div>
    </div>
    <div className="mt-4">
      <AskResearch label="Ask about these bounds" path="/research/false-discoveries" view={'/research/false-discoveries?printed=' + printed}
        suggestion="How much precision do we need to reproduce Table 1?"
        evidence={(printed ? 'Printed table' : 'Workbook') + ' inputs · ' + matches + ' of ' + results.length +
          ' bounds match Table 1. Last row mean ' + last.input + ' gives ' + last.bound.toFixed(3) + '% against ' + last.target + '% reported.'}/>
    </div>
    {['A', 'B'].map(panel => {
      const a = panel === 'A'
      return <section key={panel} className="mt-9" aria-labelledby={'panel-' + panel}>
        <h2 id={'panel-' + panel} className="font-serif text-3xl">
          {a ? 'A · Searches across accounting ratios' : 'B · Studies of published signals'}
        </h2>
        <p className="mt-2 mb-4 text-sm leading-relaxed text-muted-foreground">
          {a ? 'Divide 5% by the estimated minimum share of signals passing the test. The second study uses a cutoff of 1.96 as an approximation to 2.'
            : 'The input is the mean absolute t-statistic of published signals. The last three rows show why keeping the original precision matters.'}
        </p>
        <table className="w-full text-left text-sm tabular-nums">
          <caption className="sr-only">Panel {panel} with {printed ? 'printed' : 'workbook'} inputs. Bounds are percentages.</caption>
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="py-2 font-medium">Study</th>
              <th className="text-right pl-2 font-medium">{a ? 'Pass share' : 'Mean |t|'}</th>
              <th className="text-right pl-2 font-medium">Calculated</th>
              <th className="text-right pl-2 font-medium">Table 1</th>
            </tr>
          </thead>
          <tbody>
            {results.filter(r => r.panel === panel).map(r =>
              <tr key={r.row} className={'border-t ' + (r.match ? '' : 'bg-amber-50 text-amber-950')}>
                <th scope="row" className="py-3 font-normal text-xs sm:text-sm">
                  {r.study} <span className="block sm:inline text-xs text-muted-foreground">E{r.row}</span>
                </th>
                <td className="pl-2 text-right">{r.input}{a && '%'}</td>
                <td className="pl-2 text-right font-medium">
                  {r.bound.toFixed(3)}%
                  {!r.match && <span className="block text-xs font-semibold">Rounds to {Math.round(r.bound)}%</span>}
                </td>
                <td className="pl-2 text-right">{r.target}%</td>
              </tr>)}
          </tbody>
        </table>
      </section>
    })}
  </section>
}
