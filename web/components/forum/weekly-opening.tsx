'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { participate } from '@/app/forum/actions'
import { primary } from './interactions'

export function WeeklyOpening({ week }: { week: string }) {
  const [body, setBody] = useState('')
  const [parent, setParent] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  return <form className="space-y-3" onSubmit={async event => {
    event.preventDefault()
    if (!body.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      const result = await participate(parent ? { type: 'answer', parent, body } : { type: 'weekly', week, body })
      if (result.id) {
        router.push('/forum?thread=' + (parent || result.id) + (parent ? '&answer=' + result.id + '#entry-' + result.id : ''))
        return
      }
      if (result.existing) setParent(result.existing)
      else setError(result.error ?? 'Check the discussion before trying again.')
    } catch { setError('Couldn’t confirm your post. Check the discussion before trying again.') }
    setBusy(false)
  }}>
    <label className="block font-medium">{parent ? 'Your reply' : 'Start the discussion'}
      <textarea className="block mt-2 w-full rounded-lg bg-background border p-3 text-base font-normal" rows={4}
        required maxLength={4000} value={body} disabled={busy} onChange={e => setBody(e.target.value)}
        placeholder="What did you find? What would change your mind?"/>
    </label>
    {parent ? <p className="text-sm" role="status">This discussion has already started. Your text is still here.{' '}
      <Link className="text-teal-800 underline" target="_blank" href={'/forum?thread=' + parent}>Read the thread ↗</Link> before posting a reply.</p>
      : <p className="text-sm text-muted-foreground">You’ll open a public thread under this week’s question with your name and comment. Replies go to your inbox.</p>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <button type="submit" className={primary} disabled={!body.trim() || busy}>{busy ? 'Posting…' : parent ? 'Post public reply' : 'Post publicly'}</button>
  </form>
}
