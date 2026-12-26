'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { markRead, formatNotification, type Notice } from '@/lib/inbox'

export function MarkAllRead() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  return <button type="button" className="text-xs text-teal-800 font-medium hover:underline" disabled={busy}
    onClick={async () => {
      setBusy(true)
      try {
        await markRead()
        setFailed(false)
        router.refresh()
      } catch { setFailed(true) } finally { setBusy(false) }
    }}>{failed ? 'Couldn’t mark all read. Retry' : busy ? 'Updating…' : 'Mark all read'}</button>
}

export function NoticeLink({ notice, className, children, onOpen }: {
  notice: Notice; className: string; children?: React.ReactNode; onOpen?: () => void
}) {
  const { href, text } = formatNotification(notice)
  return <Link href={href} className={className} prefetch={false} onClick={() => {
    onOpen?.()
    if (!notice.read) void markRead(notice.id).catch(() => {})
  }}>{children ?? text}</Link>
}
