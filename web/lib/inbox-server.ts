import type { createClient } from './supabase/server'
import { mergeInbox, type Notice } from './inbox'

type Database = Awaited<ReturnType<typeof createClient>>
const sources = ['notifications', 'forum_alerts'] as const

// Older installations may have only the original inbox. The community
// migration is independent of the optional grading and follower notifications.
function missing(error: { code: string } | null) {
  return error?.code === 'PGRST205' || error?.code === '42P01'
}

export async function loadInbox(db: Database, userId: string, limit: number) {
  const results = await Promise.all(sources.map(async source => {
    const [items, unread] = await Promise.all([
      db.from(source).select('id,type,payload,read,created_at').eq('user_id', userId)
        .order('created_at', { ascending: false }).limit(limit),
      db.from(source).select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('read', false),
    ])
    if (missing(items.error)) return null
    return { rows: (items.data ?? []) as Notice[], unread: unread.count ?? 0, error: !!(items.error || unread.error) }
  }))
  return {
    notifications: mergeInbox(results.map(r => r?.rows ?? []), limit),
    unread: results.reduce((count, r) => count + (r?.unread ?? 0), 0),
    partial: results.every(r => !r) || results.some(r => r?.error),
  }
}

export async function readNotices(db: Database, userId: string, id?: string) {
  const results = await Promise.all(sources.map(async source => {
    let update = db.from(source).update({ read: true }).eq('user_id', userId).eq('read', false)
    if (id) update = update.eq('id', id)
    const { error } = await update
    return missing(error) ? null : !error
  }))
  return results.includes(true) && !results.includes(false)
}
