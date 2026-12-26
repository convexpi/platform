'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import { Bell } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { formatNotification, type Notice } from '@/lib/inbox'
import { MarkAllRead, NoticeLink } from './inbox-controls'

export function NotificationBell({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<Notice[]>([])
  const [unread, setUnread] = useState(0)
  const [failed, setFailed] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const version = useRef(0)
  const refresh = useCallback(async () => {
    const request = ++version.current
    try {
      const response = await fetch('/api/notifications', { cache: 'no-store' })
      if (!response.ok) throw new Error()
      const data = await response.json()
      if (version.current !== request) return
      setItems(data.notifications ?? [])
      setUnread(data.unread ?? 0)
      setFailed(!!data.partial)
    } catch { if (version.current === request) setFailed(true) }
  }, [])

  useEffect(() => {
    const db = createClient()
    const channel = db.channel('inbox-' + userId)
    for (const table of ['notifications', 'forum_alerts']) {
      channel.on('postgres_changes', {
        event: '*', schema: 'public', table, filter: 'user_id=eq.' + userId,
      }, () => void refresh())
    }
    channel.subscribe()
    function check() { if (!document.hidden) void refresh() }
    const start = window.setTimeout(check, 0)
    const fallback = window.setInterval(check, 60_000)
    window.addEventListener('inbox-changed', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearTimeout(start)
      window.clearInterval(fallback)
      window.removeEventListener('inbox-changed', check)
      document.removeEventListener('visibilitychange', check)
      void db.removeChannel(channel)
    }
  }, [refresh, userId])

  useEffect(() => {
    function outside(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    function escape(e: KeyboardEvent) { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [])

  return <div ref={ref} className="relative ml-auto">
    <button type="button" aria-label="Notifications" aria-expanded={open} onClick={() => {
      if (!open) void refresh()
      setOpen(!open)
    }} className="relative flex items-center justify-center w-8 h-8 rounded-md text-muted-foreground hover:bg-accent">
      <Bell size={17} />
      {unread > 0 && <span className="absolute top-0 right-0 min-w-4 rounded-full bg-teal-800 text-white text-[10px] font-medium px-1">
        {unread > 9 ? '9+' : unread}</span>}
    </button>
    {open && <section aria-label="Recent notifications"
      className="absolute -right-10 md:right-0 top-full mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-xl border bg-background shadow-lg z-50 overflow-hidden">
      <div className="px-4 py-3 border-b flex items-center justify-between gap-2">
        <Link href="/notifications" prefetch={false} onClick={() => setOpen(false)} className="text-sm font-semibold hover:underline">
          Inbox {unread > 0 && '(' + unread + ')'}</Link>
        {unread > 0 && <MarkAllRead />}
      </div>
      {failed && <p role="status" className="p-3 text-xs">Some notifications couldn’t load.</p>}
      <div className="max-h-[55vh] overflow-y-auto">
        {!items.length && !failed && <p className="p-6 text-sm text-muted-foreground">No notifications yet.</p>}
        {items.map(n => <NoticeLink key={n.id} notice={n} onOpen={() => setOpen(false)}
          className={'flex gap-2 text-sm px-4 py-3 border-b hover:bg-secondary ' + (!n.read ? 'bg-teal-50/50' : '')}>
          <span className={'shrink-0 rounded-full h-2 w-2 mt-1.5 ' + (n.read ? '' : 'bg-teal-800')} />
          <span className="break-words min-w-0">{formatNotification(n).text}
            <time className="block mt-1 text-xs text-muted-foreground" dateTime={n.created_at}>
              {new Date(n.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
            </time>
          </span>
        </NoticeLink>)}
      </div>
      <Link href="/notifications" prefetch={false} onClick={() => setOpen(false)}
        className="block text-sm font-medium text-teal-800 p-3 text-center hover:underline">View all notifications →</Link>
    </section>}
  </div>
}
