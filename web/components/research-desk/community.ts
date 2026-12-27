import { teamSteps, type TeamStep } from '@/lib/desk-teams'
import { tryCreateAdminClient } from '@/lib/supabase/admin'
import { unanswered, reputations } from '@/lib/recognition'
import type { RepRow } from '@/lib/reputation'
import type { Activity } from '@/lib/replication-teams'
import type { Notice } from '@/lib/inbox'
import type { Vote, Entry } from '@/lib/forum'

export type DeskCommunity = {
  steps: TeamStep[] | null
  open: Awaited<ReturnType<typeof unanswered>>
  standing: RepRow | null
  network: Activity[] | null
  alerts: Notice[]
  latest: Pick<Entry, 'id' | 'title' | 'answers'>[]
  scores: Record<string, Vote>
}

export async function deskCommunity(userId: string, paths: string[]): Promise<DeskCommunity | null> {
  const db = tryCreateAdminClient()
  if (!db) return null
  const [questions, scores, votes, alerts, network, teams, results, pending, open, standings] = await Promise.all([
    db.from('forum_listing').select('id,title,answers').eq('kind', 'question').gt('answers',0)
      .order('created_at', { ascending: false }).limit(3),
    db.from('forum_scores').select('target,score').in('target', paths),
    db.from('forum_votes').select('target,value').eq('user_id', userId).in('target', paths),
    db.from('forum_alerts').select('id,type,payload,read,created_at').eq('user_id', userId)
      .eq('read', false).order('created_at', { ascending: false }).limit(3),
    db.rpc('network_activity', { viewer: userId }).limit(4),
    db.from('replication_members').select('subject,task').eq('user_id',userId)
      .order('joined_at',{ascending:false}).limit(2),
    db.from('replication_reviews').select('id,subject,replication_task,reviews,different,blocked')
      .eq('author_id',userId).order('created_at',{ascending:false}),
    db.from('replication_reviews').select('id,subject').eq('reviews',0).neq('author_id',userId)
      .order('created_at').limit(1).maybeSingle(),
    unanswered(db, userId),
    reputations(db, [userId]),
  ])
  if (questions.error || scores.error || votes.error) return null
  const totals = new Map(scores.data.map(r => [r.target, r.score]))
  const mine = new Map(votes.data.map(r => [r.target, r.value]))
  const steps = teams.error || results.error || pending.error ? null
    : teamSteps(teams.data, results.data, pending.data ?? undefined)
  return { steps, open, standing: standings.get(userId) ?? null, network: network.data, alerts: alerts.data ?? [], latest: questions.data, scores: Object.fromEntries(paths.map(path => [
    path, { score: totals.get(path) ?? 0, mine: mine.get(path) ?? 0 },
  ])) }
}
