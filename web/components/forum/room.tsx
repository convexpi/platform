'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import { participate } from '@/app/forum/actions'
import { areas, forumReturn, type Area, type Entry } from '@/lib/forum'
import { Byline, Message } from './message'
import { Controls, primary } from './interactions'

type Line = Pick<Entry, 'id' | 'author_id' | 'username' | 'body' | 'created_at'>

export function Room({ area, viewer, admin }: { area: Area; viewer: string | null; admin: boolean }) {
  const [messages, setMessages] = useState<Line[] | null>(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [offline, setOffline] = useState(false)
  const [unseen, setUnseen] = useState(false)
  const log = useRef<HTMLDivElement>(null)
  const last = useRef('')
  const generation = useRef({ currentRequest: 0 })

  function toEnd() {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
    setUnseen(false)
  }
  const load = useCallback(async (sent = false) => {
    const run = ++generation.current.currentRequest
    try {
      const res = await fetch('/api/forum/rooms?room=' + area, { cache: 'no-store' })
      if (!res.ok) throw new Error()
      const data: Line[] = await res.json()
      if (run !== generation.current.currentRequest) return
      const node = log.current
      const atEnd = !node || node.scrollHeight - node.scrollTop - node.clientHeight < 70
      const newest = data.at(-1)?.id ?? ''
      setOffline(false)
      setMessages(data)
      if (atEnd || sent) requestAnimationFrame(toEnd)
      else if (newest !== last.current) setUnseen(true)
      last.current = newest
    } catch { if (run === generation.current.currentRequest) setOffline(true) }
  }, [area])

  useEffect(() => {
    const sequence = generation.current
    let timer: number
    let active = true
    async function poll() {
      if (!document.hidden) await load()
      if (active) timer = window.setTimeout(poll, 4000)
    }
    void poll()
    return () => { active = false; sequence.currentRequest++; window.clearTimeout(timer) }
  }, [load])

  return <section className="border rounded-lg overflow-hidden bg-card" aria-label="Chat room">
    <div className="p-5 bg-brand-navy text-white">
      <h2 className="font-serif text-3xl"># {areas[area].label}</h2>
      <p className="mt-1 text-sm text-white/80">{areas[area].prompt}</p>
    </div>
    <div className="px-4 py-3 border-b text-xs text-muted-foreground flex gap-3 items-center justify-between">
      <span>Public room · Latest 50 messages</span>
      <span role="status">{offline ? 'Reconnecting…' : messages ? 'Updates every 4s' : 'Loading…'}</span>
    </div>
    <div ref={log} role="log" aria-label={areas[area].label + ' messages'} tabIndex={0}
      className="max-h-[48vh] min-h-36 overflow-y-auto px-4 sm:px-5 divide-y">
      {messages?.length === 0 && <p className="py-8 text-sm text-muted-foreground">Start the conversation with a question or share what you’re working on.</p>}
      {messages?.map(m => <div key={m.id} className="py-3 space-y-1">
        <div className="flex items-center flex-wrap justify-between gap-x-3">
          <Byline entry={m} />
          {viewer && <Controls id={m.id} owner={m.author_id === viewer} moderator={admin} onChange={() => void load()} />}
        </div>
        <Message body={m.body} />
      </div>)}
    </div>
    {unseen && <button className="text-sm text-teal-800 px-5 pb-3" onClick={toEnd}>New messages ↓</button>}
    <div className="border-t p-4">
      {viewer ? <form onSubmit={async e => {
        e.preventDefault()
        if (!draft.trim() || sending) return
        setSending(true)
        setError('')
        try {
          const response = await participate({ type: 'chat', area, body: draft })
          if (response.error) setError(response.error)
          else { setDraft(''); await load(true) }
        } catch { setError('Couldn’t confirm delivery. Check the room before resending.') }
        finally { setSending(false) }
      }}>
        <div className="flex gap-2">
          <input className="border rounded-md bg-background px-3 min-w-0 flex-1 text-sm" disabled={sending} required
            value={draft} maxLength={800} onChange={e => setDraft(e.target.value)}
            placeholder="Write a public message" aria-label="Message" />
          <button className={primary} disabled={!draft.trim() || sending}><Send size={14}/>Send</button>
        </div>
        {error && <p className="text-red-700 text-sm mt-2" role="alert">{error}</p>}
      </form> : <Link className={primary} href={forumReturn('/forum?room=' + area)}>Sign in to chat</Link>}
    </div>
  </section>
}
