import { tryCreateAdminClient } from '@/lib/supabase/admin'
import type { Activity } from '@/lib/replication-teams'
import type { Notice } from '@/lib/inbox'
import type { Vote, Entry } from '@/lib/forum'

export type DeskCommunity = {
  network: Activity[] | null
  alerts: Notice[]
  latest: Pick<Entry, 'id' | 'title' | 'answers'>[]
  scores: Record<string, Vote>
}

export async function deskCommunity(userId: string, paths: string[]): Promise<DeskCommunity | null> {
  const db = tryCreateAdminClient()
  if (!db) return null
  const [questions, scores, votes, alerts, network] = await Promise.all([
    db.from('forum_listing').select('id,title,answers').eq('kind', 'question')
      .order('created_at', { ascending: false }).limit(3),
    db.from('forum_scores').select('target,score').in('target', paths),
    db.from('forum_votes').select('target,value').eq('user_id', userId).in('target', paths),
    db.from('forum_alerts').select('id,type,payload,read,created_at').eq('user_id', userId)
      .eq('read', false).order('created_at', { ascending: false }).limit(3),
    db.rpc('network_activity', { viewer: userId }).limit(4),
  ])
  if (questions.error || scores.error || votes.error) return null
  const totals = new Map(scores.data.map(r => [r.target, r.score]))
  const mine = new Map(votes.data.map(r => [r.target, r.value]))
  return { network: network.data, alerts: alerts.data ?? [], latest: questions.data, scores: Object.fromEntries(paths.map(path => [
    path, { score: totals.get(path) ?? 0, mine: mine.get(path) ?? 0 },
  ])) }
}
