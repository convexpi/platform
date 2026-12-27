'use client'

import Link from 'next/link'
import { AskResearch } from '@/components/forum/ask-research'
import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import type { WindowChallenge } from '@/lib/window-challenge'

const delta = (n: number) => (n > 0 ? '+' : '') + n.toFixed(3)
const link = 'text-sm font-medium text-teal-800 hover:underline'

export function Experiment({ run }: { run: WindowChallenge }) {
  const [choice, setChoice] = useState<number | null>(null)
  const [copied, setCopied] = useState<'done'|'manual'|null>(null)
  const { first, last, dropFirst, dropLast, dropBoth, baseline, count } = run
  const rows = [
    { label: 'Full sample', count, score: baseline, delta: 0 },
    { label: 'Omit ' + first, ...dropFirst },
    { label: 'Omit ' + last, ...dropLast },
    { label: 'Omit both', ...dropBoth },
  ]
  const scale = Math.max(...rows.map(r => Math.abs(r.delta))) || 1
  const path = '/challenge?study=' + run.id
  const short = run.frequency === 'daily' ? 'days' : 'months'
  const larger = run.winner === first ? dropFirst : dropLast
  const smaller = run.winner === first ? dropLast : dropFirst
  const other = run.winner === first ? last : first
  return <div className="min-w-0">
    <header className="bg-brand-navy text-white rounded-t-xl px-5 py-6 sm:p-8">
      <p className="text-xs font-semibold text-[#edd097] uppercase tracking-widest">{run.label} · No coding required</p>
      <h1 className="my-3 font-serif text-4xl sm:text-5xl leading-tight">Which year matters more?</h1>
      <p className="max-w-xl text-[15px] text-white/85 leading-relaxed">A strategy’s gross Sharpe ratio compares its average return with how much returns vary, before costs. Which end of the sample changes that ratio more when you remove it?</p>
      <div className="flex items-end justify-between gap-4 mt-6">
        <div><p className="text-xs text-white/75">Full sample · Gross Sharpe</p>
          <p className="font-serif text-4xl mt-1 tabular-nums">{baseline.toFixed(3)}</p>
        </div>
        <div className="text-right text-xs leading-relaxed text-white/80">
          <p>{count} {run.frequency} returns</p><p>{run.start} to {run.end}</p>
        </div>
      </div>
      <div aria-hidden="true" className="flex mt-3 h-2 rounded-full overflow-hidden gap-[2px]">
        {[count-dropFirst.count,dropBoth.count,count-dropLast.count].map((n,i) =>
          <div key={i} className={i===1?'bg-white/20':'bg-[#edd097]'} style={{flexGrow:n}}/>)}
      </div>
    </header>
    <section aria-label="Window comparison" className="rounded-b-xl bg-card border border-t-0 p-5 sm:p-8">
      {choice===null ? <>
        <h2 className="font-serif text-2xl">Make a prediction</h2>
        <p className="text-sm text-muted-foreground mt-1">Choose the larger change in either direction. Your guess stays private.</p>
        <div className="grid grid-cols-2 gap-3 mt-5">
          {[[first,count-dropFirst.count],[last,count-dropLast.count]].map(([year,n]) =>
            <button key={year} className="border rounded-lg py-5 px-2 text-teal-800 border-teal-800/40 hover:bg-teal-50 hover:border-teal-800" onClick={()=>setChoice(year)}>
              <span className="block font-serif text-2xl sm:text-3xl">Omit {year}</span>
              <span className="block text-xs mt-1">{n} {short}</span>
            </button>)}
        </div>
        <button type="button" className={link + ' mt-4'} onClick={()=>setChoice(0)}>Skip to the calculation →</button>
      </> : <>
        <div role="status">
          <h2 className="font-serif text-2xl sm:text-3xl">{run.winner} had the larger effect</h2>
          <p className="mt-2 text-sm leading-relaxed">{choice ? 'You picked ' + choice + '. ' : ''}Leaving out {run.winner} {larger.delta > 0 ? 'raised' : 'lowered'} the ratio by {Math.abs(larger.delta).toFixed(3)}. Leaving out {other} {smaller.delta > 0 ? 'raised' : 'lowered'} it by {Math.abs(smaller.delta).toFixed(3)}.</p>
        </div>
        <table className="w-full text-sm mt-4 text-right tabular-nums">
          <caption className="sr-only">Gross Sharpe after removing years</caption>
          <thead className="text-xs text-muted-foreground"><tr><th className="text-left">Sample</th><th>Rows</th><th>Sharpe</th><th>Change</th></tr></thead>
          <tbody>{rows.map((row,i)=><tr key={row.label} className="border-t">
            <th className="text-left font-medium py-3">{row.label}</th><td>{row.count}</td><td>{row.score.toFixed(3)}</td>
            <td className="w-[35%] sm:pl-5"><div className="flex items-center gap-2 justify-end">
              <div aria-hidden="true" className="relative hidden sm:block h-5 grow before:absolute before:left-1/2 before:h-full before:w-px before:bg-border">
                <div className={'absolute h-2.5 top-1 ' + (row.delta>0?'bg-teal-700 left-1/2':'bg-[#b3842f] right-1/2')}
                  style={{width: Math.abs(row.delta)/scale*50+'%'}}/>
              </div>
              <span className="w-14">{i ? delta(row.delta) : '—'}</span>
            </div></td>
          </tr>)}</tbody>
        </table>
        <details className="text-sm py-3 border-y">
          <summary className="cursor-pointer font-medium">How to reproduce this</summary>
          <p className="my-2 text-muted-foreground leading-relaxed">Remove all saved rows from the named calendar years. Divide the remaining mean return by its sample standard deviation and multiply by √{run.periods}. Changes use unrounded values. Boundary years can be partial.</p>
          <p className="text-muted-foreground mb-3">This tests the saved return series. It cannot establish whether the original portfolio was built correctly.</p>
          <pre className="text-xs whitespace-pre-wrap break-words bg-secondary p-3 rounded">{run.evidence}</pre>
        </details>
        <h3 className="mt-5 mb-1 font-serif text-2xl">What would you check next?</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">Bring the numbers to the team and add your interpretation. You choose whether to join and publish.</p>
        <div className="flex items-center gap-4 flex-wrap mt-4">
          <AskResearch path={'/replications/' + run.id} label="Ask about these results"
            suggestion="Why does dropping both years have a different effect from dropping each one separately?"
            evidence={run.evidence}/>
          <Link href={'/teams?study=' + run.id + '&check=years'} className="px-4 py-2.5 rounded-lg text-sm bg-brand-navy text-white">Prepare a team finding →</Link>
          <button type="button" className={link + ' inline-flex gap-1 items-center'} onClick={async()=>{
            try { await navigator.clipboard.writeText(window.location.origin + path); setCopied('done') }
            catch { setCopied('manual') }
          }}>{copied==='done'?<Check size={15}/>:<Copy size={15}/>}{copied==='done'?'Link copied':'Copy challenge link'}</button>
          <button className={link} onClick={()=>{setChoice(null);setCopied(null)}}>Try again</button>
        </div>
        {copied==='manual' && <input className="mt-3 w-full border p-2 text-sm" aria-label="Challenge link" readOnly onFocus={e=>e.target.select()} value={window.location.origin + path}/>}
      </>}
    </section>
  </div>
}
