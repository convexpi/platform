'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bell, Check, ChevronDown, ChevronUp, Flag, MessageCircle, Plus, Trash2 } from 'lucide-react'
import { discussion, forumReturn, areas, areaKeys, type Area, type Command, type Vote } from '@/lib/forum'
import { outcomes, isOutcome } from '@/lib/replication-review'
import { AskResearch } from './ask-research'
import { participate, researchTally } from '@/app/forum/actions'

export const primary = 'inline-flex items-center gap-2 text-sm font-medium bg-brand-navy text-white hover:bg-teal-900 px-4 py-2.5 rounded-md disabled:opacity-60'
const field = 'w-full bg-background rounded-md px-3 py-2 text-sm border'
const retry = 'Couldn’t confirm this change. Refresh and try again.'

export function Voting({ target, initial, login, own = false, label, answer }: {
  target: string; initial: Vote; login: string | null; own?: boolean; label: string; answer?: boolean
}) {
  const router = useRouter()
  const [result, setResult] = useState<Vote | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { score, mine } = result ?? initial
  async function vote(value: number) {
    setBusy(true)
    setError('')
    try {
      const response = await participate({ type: 'vote', target, value: value === mine ? 0 : value })
      if (response.vote) {
        setResult(response.vote)
        if (answer && (score >= 2) !== (response.vote.score >= 2)) router.refresh()
      } else setError(response.error ?? retry)
    } catch { setError(retry) } finally { setBusy(false) }
  }
  function control(direction: number) {
    const Icon = direction === 1 ? ChevronUp : ChevronDown
    const text = (direction === 1 ? 'Upvote ' : 'Downvote ') + label
    const cls = 'rounded-md p-1.5 hover:bg-secondary aria-pressed:bg-teal-800 aria-pressed:text-white disabled:opacity-40'
    if (login) return <Link href={forumReturn(login)} aria-label={'Sign in to ' + text.toLowerCase()} className={cls}><Icon size={18} /></Link>
    return <button type="button" title={own ? 'Your post' : text} aria-label={text} aria-pressed={mine === direction}
      className={cls} disabled={own || busy} onClick={() => vote(direction)}><Icon size={18} /></button>
  }
  return <div className="inline-flex flex-col items-start">
    <div className="inline-flex items-center rounded-lg border bg-card text-foreground text-sm">
      {control(1)}<output className="font-semibold tabular-nums min-w-6 text-center" aria-label={'Score for ' + label}>{score}</output>{control(-1)}
    </div>
    {error && <span className="text-xs text-red-700 mt-1" role="alert">{error}</span>}
  </div>
}

export function ResearchActions({ path, evidence, suggestion }: { path: string; evidence?: string; suggestion?: string }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof researchTally>>>(null)
  useEffect(() => {
    let active = true
    researchTally(path).then(value => { if (active) setData(value) }).catch(() => {})
    return () => { active = false }
  }, [path])
  const href = discussion(path)
  return <div className="flex items-center flex-wrap gap-x-4 gap-y-2 my-5 text-sm">
    {data && <Voting target={path} label="this research" initial={data} login={data.signedIn ? null : href} />}
    <AskResearch path={path} evidence={evidence} suggestion={suggestion}
      label={path.startsWith('/papers/') ? 'Ask about this paper' : path.startsWith('/replications/') ? 'Ask about this result' : 'Ask a question'}/>
    <Link href={href} className="inline-flex items-center gap-1.5 font-medium text-teal-800 hover:underline">
      <MessageCircle size={16} /> Discuss this research{data?.questions ? ' (' + data.questions + ')' : ''}</Link>
    <Link href="/forum?room=research" className="text-muted-foreground hover:underline">Join research chat →</Link>
  </div>
}

export function FollowQuestion({ id, initial }: { id: string; initial: boolean }) {
  const [following, setFollowing] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return <div>
    <button type="button" className="inline-flex items-center gap-1.5 text-sm text-teal-800 hover:underline"
      aria-pressed={following} title={following ? 'Stop receiving replies' : 'Get replies in your inbox'}
      disabled={busy} onClick={async () => {
        setBusy(true)
        setError('')
        try {
          const response = await participate({ type: following ? 'unfollow' : 'follow', id })
          if (response.error) setError(response.error)
          else setFollowing(!following)
        } catch { setError(retry) } finally { setBusy(false) }
      }}>
      {following ? <Check size={15} /> : <Bell size={15} />}{following ? 'Following question' : 'Follow question'}
    </button>
    {error && <p role="alert" className="text-xs">{error}</p>}
  </div>
}

export function Composer({ parent, area, subject, signedIn, back, canReview, initialTitle }: {
  parent?: string; area: Area; subject?: string; signedIn: boolean; back: string; canReview?: boolean; initialTitle?: string
}) {
  const [open, setOpen] = useState(!!parent)
  const [choice, setChoice] = useState('')
  const review = canReview && isOutcome(choice) ? choice : undefined
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const router = useRouter()
  const label = parent ? 'Post an answer' : 'Ask a question'
  if (!signedIn) return <Link href={forumReturn(back)} className={primary}>Sign in to {label.toLowerCase()}</Link>
  if (!open) return <button type="button" className={primary} onClick={() => setOpen(true)}><Plus size={16} /> {label}</button>
  return <form className="w-full space-y-3 rounded-lg border p-4 bg-card" onSubmit={async e => {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    const body = String(fd.get('body'))
    setBusy(true)
    setError('')
    try {
      const response = await participate(parent ? { type: 'answer', body, parent, ...(review && { outcome: review }) } : {
        type: 'question', body, title: String(fd.get('title')), area: fd.get('area') as Area, subject: subject ?? null,
      })
      if (response.error) return setError(response.error)
      form.reset()
      setChoice('')
      if (review && response.id) router.push(back + '&answer=' + response.id + '#entry-' + response.id)
      else if (parent) router.refresh()
      else { setOpen(false); router.push('/forum?thread=' + response.id) }
    } catch { setError(retry) } finally { setBusy(false) }
  }}>
    <h2 className="font-serif text-2xl">{parent ? 'Your answer' : label}</h2>
    {canReview && <label className="block text-sm">Type of contribution
      <select className={field + ' mt-1'} value={choice} disabled={busy} onChange={e => setChoice(e.target.value)}>
        <option value="">Discussion only</option>
        {Object.entries(outcomes).map(([key, title]) => <option key={key} value={key}>Review · {title}</option>)}
      </select>
    </label>}
    {review && <p className="text-sm text-muted-foreground">{review === 'blocked'
      ? 'Which step failed? Include the inputs, error and what would let you finish.'
      : 'Give the code or data version, dates, expected and observed values, and the tolerance you used.'}</p>}
    {!parent && <>
      <select aria-label="Forum category" className={field} name="area" defaultValue={area}>
        {areaKeys.map(k => <option key={k} value={k}>{areas[k].label}</option>)}
      </select>
      <input name="title" defaultValue={initialTitle} className={field} required minLength={8} maxLength={160} aria-label="Question title" placeholder="What would you like to know?" />
    </>}
    <textarea name="body" className={field} required rows={4} minLength={review ? 30 : 1} maxLength={4000} aria-label={review ? 'Review evidence' : parent ? 'Your answer' : 'Question details'}
      placeholder={review ? 'Describe your check in at least 30 characters.' : parent ? 'Explain your reasoning. Link to the paper, data or code when you can.' : 'Share context, what you tried and where you got stuck.'} />
    <p className="text-xs text-muted-foreground">{!parent && 'You’ll receive replies in your inbox. '}Public post · Use plain text and full https links. Leave out private data and credentials.</p>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <button type="submit" disabled={busy} className={primary}>{busy ? 'Posting…' : review ? 'Post review' : parent ? 'Post answer' : 'Post question'}</button>
    {!parent && <button className="ml-4 text-sm" type="button" disabled={busy} onClick={() => setOpen(false)}>Cancel</button>}
  </form>
}

export function Controls({ id, owner, moderator, canAccept, accepted, review, question, onChange }: {
  id: string; owner: boolean; moderator: boolean; canAccept?: boolean; accepted?: boolean
  review?: boolean; question?: boolean; onChange?: () => void
}) {
  const router = useRouter()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [reported, setReported] = useState(false)
  async function run(type: Extract<Command, { id: string }>['type']) {
    if (type === 'remove' && !window.confirm(question ? 'Remove the question and its answers?' : 'Remove this post?')) return
    setBusy(true)
    setMessage('')
    try {
      const response = await participate({ type, id })
      if (response.error) setMessage(response.error)
      else if (type === 'report') setReported(true)
      else if (onChange) onChange()
      else if (question && type === 'remove' && !review) router.push('/forum')
      else router.refresh()
    } catch { setMessage(retry) } finally { setBusy(false) }
  }
  const cls = 'inline-flex items-center gap-1 py-1 hover:underline'
  return <fieldset disabled={busy} className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
    {canAccept && <button className={cls + ' text-teal-800'} onClick={() => run(accepted ? 'unaccept' : 'accept')}>
      <Check size={14} />{accepted ? 'Undo acceptance' : 'Accept answer'}</button>}
    {review && <button className={cls} onClick={() => run('dismiss')}>Dismiss reports</button>}
    {!owner && !moderator && (reported ? <span role="status">Reported for review</span> :
      <button className={cls} onClick={() => run('report')}><Flag size={12} /> Report</button>)}
    {(owner || moderator) && <button className={cls} onClick={() => run('remove')}><Trash2 size={12} /> Remove</button>}
    {message && <span role="alert">{message}</span>}
  </fieldset>
}
