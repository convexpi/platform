import { redirect } from 'next/navigation'
import { formatNotification, type Notice as Notification } from '@/lib/inbox'
import { loadInbox } from '@/lib/inbox-server'
import { MarkAllRead, NoticeLink } from '@/components/inbox-controls'
import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Notifications — ConvexPi' }

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60_000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d}d ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default async function NotificationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/notifications')

  const { notifications, unread, partial } = await loadInbox(supabase, user.id, 1000)

  // Group by date
  const groups: { label: string; items: Notification[] }[] = []
  for (const n of notifications) {
    const d = new Date(n.created_at)
    const now = new Date()
    const diffDays = Math.floor((now.getTime() - d.getTime()) / 86_400_000)
    const label = diffDays === 0 ? 'Today'
      : diffDays === 1 ? 'Yesterday'
      : diffDays < 7 ? 'This week'
      : diffDays < 30 ? 'This month'
      : d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

    const last = groups[groups.length - 1]
    if (last?.label === label) {
      last.items.push(n)
    } else {
      groups.push({ label, items: [n] })
    }
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-2xl">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium tracking-widest text-primary uppercase mb-2">Inbox</p>
          <h1 className="text-2xl font-semibold">Notifications</h1>
          {unread > 0 && (
            <p className="text-sm text-muted-foreground mt-1">{unread} unread</p>
          )}
        </div>
        {unread > 0 && <MarkAllRead />}
      </div>
      {partial && <p role="status">Some notifications couldn’t load. Refresh to try again.</p>}
      {notifications.length === 0 && !partial ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <p className="text-sm font-medium text-foreground mb-1">All caught up</p>
          <p className="text-xs text-muted-foreground">
            You&apos;ll see notifications here for replies to questions you follow, accepted answers, followers and grading results.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {groups.map(group => (
            <div key={group.label}>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">
                {group.label}
              </p>
              <div className="rounded-xl border overflow-hidden">
                {group.items.map((n, i) => {
                  const { text } = formatNotification(n)
                  return (
                    <NoticeLink
                      key={n.id}
                      notice={n}
                      className={`flex items-start gap-4 px-4 py-3.5 hover:bg-muted/40 transition-colors ${i > 0 ? 'border-t' : ''} ${!n.read ? 'bg-primary/5' : ''}`}
                    >
                      <span className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${!n.read ? 'bg-primary' : 'bg-transparent'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-foreground break-words leading-relaxed">{text}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{timeAgo(n.created_at)}</p>
                      </div>
                    </NoticeLink>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
