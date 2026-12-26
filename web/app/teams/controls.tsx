'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { tasks, type Task } from '@/lib/replication-teams'
import { collaborate } from './actions'

const primary = 'text-sm font-medium rounded-md bg-brand-navy text-white px-4 py-2 disabled:opacity-60'
const field = 'mt-1 block w-full rounded-md bg-background border p-3 text-sm'
export function TeamControls({ study, current, draft }: { study: string; current?: Task; draft?: string }) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [error, setError] = useState('')
  return <form className="mt-4" onSubmit={event => {
    event.preventDefault()
    const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter)
    setError('')
    start(async () => {
      try {
        const result = await collaborate(data)
        if (result.error) setError(result.error)
        else if (result.thread) router.push('/forum?thread=' + result.thread)
        else router.refresh()
      } catch { setError('Couldn’t confirm the change. Reload to check.') }
    })
  }}>
    <input type="hidden" name="study" value={study}/>
    <fieldset disabled={busy} className="grid gap-3">
      {current ? <>
        <input type="hidden" name="task" value={current}/>
        <div className="flex justify-between items-baseline gap-2 text-sm">
          <strong>My task · {tasks[current]}</strong>
          <button name="action" value="leave" formNoValidate className="shrink-0 text-muted-foreground underline">Leave team</button>
        </div>
        <p className="text-xs text-muted-foreground">Leaving keeps published results in the discussion. Leave and rejoin to switch tasks.</p>
        <label className="text-sm font-medium">What did you find?
          <input name="finding" required minLength={8} maxLength={100} className={field} placeholder="Summarize one result or discrepancy" />
        </label>
        <label className="text-sm font-medium">Evidence and steps
          <textarea name="evidence" defaultValue={draft} required minLength={30} maxLength={3500} className={field} rows={5}
            placeholder="Include the data source, dates, code or commit, expected and observed values, and what you want checked."/>
        </label>
        <p className="text-xs text-muted-foreground">Results are public forum posts. Use public data and keep credentials and personal details out.</p>
        <button name="action" value="publish" className={primary}>Publish for review</button>
      </> : <>
        <label className="text-sm font-medium">Choose a task
          <select name="task" defaultValue={draft ? 'stress' : 'baseline'} className={field}>{Object.entries(tasks).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select>
        </label>
        <p className="text-xs leading-relaxed text-muted-foreground">Your username and task will be public. Each person can run an independent check.</p>
        <button name="action" value="join" className={primary}>Join team</button>
      </>}
    </fieldset>
    {error && <p role="alert" className="text-sm mt-2 text-red-700">{error}</p>}
  </form>
}
