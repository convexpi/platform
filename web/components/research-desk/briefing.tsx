'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Check, ChevronDown, Download } from 'lucide-react'
import { newResearch, standingsUpdate, type DeskVisit } from '@/lib/desk-briefing'
import { deskDate, type Standings, type Story } from '@/lib/research-desk'
import { dismissBriefing, recordVisit } from './visits'

type Props = {
  userId: string
  visit: DeskVisit
  items: Story[]
  topics: string[]
  board: Standings | null
}

type Group = 'added' | 'followed' | 'matches'

export function Briefing({ userId, visit, items, topics, board }: Props) {
  const [expanded, setExpanded] = useState<Group | null>(null)
  const [status, setStatus] = useState<'pending' | 'ready' | 'saving' | 'dismissed' | 'stale'>('pending')
  const started = useRef(false)
  useEffect(() => {
    // A server render, prefetch or background tab isn't a visit.
    function onVisible() {
      if (document.visibilityState !== 'visible' || started.current) return
      started.current = true
      recordVisit(userId, visit).then(ok => setStatus(ok ? 'ready' : 'stale')).catch(() => setStatus('stale'))
    }
    onVisible()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [userId, visit])

  async function dismiss() {
    setStatus('saving')
    try {
      setStatus(await dismissBriefing(userId, visit) ? 'dismissed' : 'stale')
    } catch {
      setStatus('stale')
    }
  }

  const groups = newResearch(items, visit, topics)
  const standings = standingsUpdate(visit, board)
  if (status === 'dismissed' || (!groups.added.length && !standings)) return null
  const drawer = expanded && groups[expanded].length ? groups[expanded] : null

  function groupButton(group: Group, one: string, many: string) {
    const count = groups[group].length
    if (!count) return null
    const active = group === expanded
    return <button type="button" aria-expanded={active} onClick={() => setExpanded(active ? null : group)}
      className="flex gap-1.5 items-center text-sm py-1 font-medium text-teal-900 hover:underline underline-offset-4 aria-expanded:underline">
      <span className="font-semibold tabular-nums">{count}</span>{count === 1 ? one : many}
      <ChevronDown className={active ? 'rotate-180' : ''} size={14} />
    </button>
  }

  return <section className="mb-6 border border-l-[3px] border-l-brand-gold rounded-r-lg bg-card px-4 sm:px-5 py-3"
    aria-label="Since your last visit">
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-navy">Since your last visit</h2>
      {status !== 'stale' && <button type="button" onClick={dismiss} disabled={status !== 'ready'}
        className="flex gap-1 items-center py-1 text-xs text-muted-foreground hover:underline disabled:opacity-60">
        <Check size={14} />{status === 'saving' ? 'Saving…' : 'Mark as seen'}
      </button>}
    </div>
    <div className="flex flex-wrap items-center gap-x-5 gap-y-0.5 mt-1">
      {groupButton('added', 'new item', 'new items')}
      {groupButton('followed', 'project from someone you follow', 'projects from people you follow')}
      {groupButton('matches', 'topic match', 'topic matches')}
      {standings && board && <Link href="/compete/sp500-nextday#standings"
        className="flex items-center flex-wrap gap-x-2 text-sm py-1 text-teal-900 hover:underline break-words min-w-0">
        <span className="text-muted-foreground text-xs">S&amp;P 500 · {deskDate(board.date)}</span>
        <span className="max-w-full font-medium">{standings} <ArrowUpRight className="inline" size={14} /></span>
      </Link>}
    </div>
    {drawer && <ul className="mt-2 border-t divide-y max-h-72 overflow-auto">
      {drawer.map(item => <li key={item.href}>
        <a href={item.href} download={item.kind === 'Notebook'}
          className="group flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-x-4 gap-y-1 py-3">
          <span className="text-sm font-medium group-hover:underline break-words">
            {item.title} {item.kind === 'Notebook' && <Download size={14} className="inline" />}
          </span>
          <span className="text-xs text-muted-foreground sm:max-w-[45%] sm:text-right break-words">
            {item.kind} · {item.followed ? item.by : item.topics.filter(t => topics.includes(t)).join(' · ') || deskDate(item.date)}
          </span>
        </a>
      </li>)}
    </ul>}
    {status === 'stale' && <p className="mt-2 text-xs text-muted-foreground" role="status">
      This visit couldn’t be synced. Refresh the desk for the latest briefing.
    </p>}
  </section>
}
