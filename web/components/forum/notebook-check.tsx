'use client'

import { useState } from 'react'
import { compareRun, type Baseline } from '@/lib/replication-review'

export function NotebookCheck({ reference, study }: { reference: Baseline; study: string }) {
  const [count, setCount] = useState('')
  const [score, setScore] = useState('')
  const comparison = compareRun(reference, count.trim(), score.trim())
  const field = 'block w-full mt-1 bg-background p-2 rounded border text-sm'
  return <details className="rounded-lg bg-secondary/60 px-4 py-3 text-sm">
    <summary className="font-medium text-teal-800 cursor-pointer">Check your notebook output</summary>
    <p className="mt-3 leading-relaxed">Run the <a className="underline" download href={'/research/notebooks/' + study + '.ipynb'}>study notebook</a> through the first gross Sharpe calculation. Enter your output below. Both values stay in this browser.</p>
    <div className="grid grid-cols-2 gap-3 my-3">
      <label className="min-w-0">Observations
        <input inputMode="numeric" maxLength={10} className={field} value={count} onChange={e => setCount(e.target.value)}/>
      </label>
      <label className="min-w-0">Gross Sharpe
        <input maxLength={24} className={field} value={score} onChange={e => setScore(e.target.value)}/>
      </label>
    </div>
    <p className="text-xs text-muted-foreground leading-relaxed">Notebook baseline · {reference.first} to {reference.last}<br/>
      {reference.observations} observations · Gross Sharpe {reference.sharpe.toFixed(3)}</p>
    <p role="status" className="mt-2 leading-relaxed font-medium">{comparison}</p>
    <p className="text-xs text-muted-foreground mt-2">This checks the saved returns only. A review should address the contributor’s specific claim.</p>
  </details>
}
