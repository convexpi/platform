'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Copy, X } from 'lucide-react'
import { participate, researchTally } from '@/app/forum/actions'
import { discussion, forumReturn } from '@/lib/forum'
import { clearDraft, questionBody, readDraft, saveDraft, sourceLink, type QuestionDraft, type QuestionSource } from '@/lib/research-question'

const primary = 'bg-brand-navy text-white rounded-lg px-3 sm:px-4 py-2.5 font-medium hover:bg-teal-900 disabled:opacity-60'
const field = 'block mt-1.5 w-full border rounded-lg bg-background px-3 py-2.5 text-base sm:text-sm font-normal'
const link = 'text-teal-800 font-medium hover:underline'

export default function QuestionEditor({ source, token, dismiss }: {
  source: QuestionSource; token?: string; dismiss?: () => void
}) {
  const { path } = source
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const [saved] = useState(() => token ? readDraft(path, token) : null)
  const [draft, setDraft] = useState<QuestionDraft>(() => saved ?? {
    ...source, title: source.suggestion?.slice(0,160) ?? '', details: '', include: true,
  })
  const [context, setContext] = useState<Awaited<ReturnType<typeof researchTally>>>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copy, setCopy] = useState<'done'|'manual'|null>(null)
  const body = questionBody(draft)
  const text = draft.title.trim() + '\n\n' + body
  const ready = draft.title.trim().length >= 8 && !!draft.details.trim() && body.length <= 4000
  const signedIn = context?.signedIn

  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    let active = true
    researchTally(path).catch(() => null).then(result => { if (active) setContext(result) })
    return () => { active = false; element.close() }
  }, [path])

  function change(edit: Partial<QuestionDraft>) {
    setDraft({ ...draft, ...edit })
    setCopy(null)
    setError('')
  }
  function close() {
    if (busy) return
    if ((saved || draft.details || draft.title !== (source.suggestion ?? '')) && !window.confirm('Discard this draft?')) return
    if (token) {
      clearDraft(token)
      router.replace(discussion(path), {scroll:false})
    } else dismiss?.()
  }

  async function submit() {
    if (!context || busy) return
    setError('')
    if (!signedIn) {
      try {
        const next = saveDraft(draft, token)
        window.location.assign(forumReturn(next))
      } catch {
        setError('This tab couldn’t save the draft. Copy it before signing in from the forum.')
      }
      return
    }
    if (!ready) {
      setError('Give the title at least 8 characters, add your own details and keep the attached post within 4,000 characters.')
      return
    }
    setBusy(true)
    try {
      const result = await participate({ type:'question', title:draft.title.trim(), body, area:'research', subject:path })
      if (!result.id) {
        setError(result.error ?? 'Couldn’t confirm the post. Check the forum before trying again.')
        setBusy(false)
        return
      }
      if (token) clearDraft(token)
      const destination = '/forum?thread=' + result.id
      if (token) router.replace(destination)
      else router.push(destination)
    } catch {
      setError('Couldn’t confirm the post. Check the forum before trying again.')
      setBusy(false)
    }
  }

  return <dialog ref={dialog} aria-labelledby="research-question-heading" onCancel={event => { event.preventDefault(); close() }}
    className="m-auto w-[calc(100%_-_1.5rem)] max-w-xl max-h-[94dvh] overflow-hidden rounded-xl bg-card text-foreground shadow-xl backdrop:bg-brand-navy/55 overscroll-contain text-sm leading-relaxed text-left font-normal [overflow-wrap:anywhere]">
    <form className="flex flex-col max-h-[94dvh]" onSubmit={event => { event.preventDefault(); void submit() }}>
      <header className="bg-brand-navy text-white px-4 py-3 sm:p-5 sm:px-7 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <p className="uppercase text-[11px] text-[#edd097] font-semibold tracking-widest">Research forum · Public question</p>
          <button aria-label="Close question" type="button" className="p-1 hover:bg-white/10 rounded" disabled={busy} onClick={close}><X size={19}/></button>
        </div>
        <h2 id="research-question-heading" className="font-serif text-3xl mt-1">{saved ? 'Review your question' : 'Ask the community'}</h2>
      </header>
      <div className="min-h-0 overflow-y-auto px-4 sm:px-7 py-4 space-y-3 sm:space-y-4">
        {token && !saved && <p role="alert">This draft is unavailable. Return to the original browser tab or start a new question here.</p>}
        <section className="bg-secondary/70 px-3 py-2.5 border-l-2 border-brand-gold rounded-r-lg">
          <a href={sourceLink(draft)} className={link} target="_blank" rel="noopener">{context?.item.title ?? path} ↗</a>
          <p className="text-xs mt-1 text-muted-foreground">The source link will appear in your post.</p>
          {draft.evidence && <>
            <label className="mt-2 flex gap-2 items-center text-sm font-medium">
              <input type="checkbox" checked={draft.include} onChange={e=>change({ include:e.target.checked })} className="accent-teal-800"/>
              Include these details
            </label>
            <p className={'mt-1 whitespace-pre-line ' + (draft.include ? '' : 'text-muted-foreground line-through')}>{draft.evidence}</p>
          </>}
        </section>
        {!!context?.recent.length && <details>
          <summary className="cursor-pointer text-teal-800 font-medium">Recent discussions on this source ({context.recent.length})</summary>
          {context.recent.map(q=><a key={q.id} className={link + ' block border-b py-2'} href={'/forum?thread='+q.id} target="_blank" rel="noopener">{q.title} ↗</a>)}
        </details>}
        <label className="font-medium block">Question title
          <textarea className={field + ' [field-sizing:content] min-h-11'} rows={2} maxLength={160}
            value={draft.title} onChange={e=>change({title:e.target.value.replace(/[\r\n]+/g,' ')})}
            placeholder="What would you like to understand?" disabled={busy}/>
        </label>
        <label className="font-medium block">Your details
          <textarea className={field} rows={3} maxLength={4000} value={draft.details} disabled={busy}
            onChange={e=>change({details:e.target.value})} placeholder="Which assumption, data point or calculation are you questioning? What have you tried?"/>
        </label>
        <div className="flex justify-between gap-4 text-xs text-muted-foreground">
          <span>Leave out private information. Replies go to your inbox.</span>
          <span className={'shrink-0 tabular-nums ' + (body.length>4000?'text-red-700':'')}>{body.length} / 4000</span>
        </div>
        {context === null ? <p role="alert">Discussion is unavailable. You can still copy your draft.</p> :
          context && !signedIn && <p className="text-sm">Keep this tab open to review your draft after signing in.</p>}
        {copy==='manual' && <textarea readOnly rows={5} aria-label="Copy draft manually" className={field} onFocus={e=>e.target.select()} value={text}/>}
      </div>
      <div className="px-4 sm:px-7 py-3 sm:py-4 border-t shrink-0">
        {error && <p role="alert" className="text-red-700 mb-2">{error}</p>}
        <div className="flex gap-3 sm:gap-4 flex-wrap items-center">
          <button className={primary} disabled={busy || !context}>{busy ? 'Posting…' : context === undefined ? 'Loading…' : signedIn === false ? 'Sign in to continue' : 'Post question'}</button>
          <button className={link+' inline-flex items-center gap-1.5'} type="button" onClick={async()=>{
            try { await navigator.clipboard.writeText(text); setCopy('done') }
            catch { setCopy('manual') }
          }}>{copy==='done'?<Check size={15}/>:<Copy size={15}/>}<span aria-live="polite">{copy==='done'?'Copied':'Copy draft'}</span></button>
          <button type="button" className="hidden sm:block" onClick={close} disabled={busy}>Cancel</button>
        </div>
      </div>
    </form>
  </dialog>
}
