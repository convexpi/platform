import type { SupabaseClient } from '@supabase/supabase-js'
import type { Outcome } from './replication-review'
import type { RepRow } from './reputation'

export type Credit = {
  answer_id: string; thread_id: string; title: string; username: string | null
  points: number; review_outcome: Outcome | null
}

export async function recentCredits(db: SupabaseClient, userId?: string): Promise<Credit[] | null> {
  let query = db.from('research_credits').select('answer_id,thread_id,title,username,points,review_outcome')
  if (userId) query = query.eq('author_id', userId)
  const { data } = await query.order('created_at', { ascending: false }).order('answer_id').limit(4)
  return data
}

// One bounded lookup for the whole page. Never send the service client to the browser.
export async function reputations(db: SupabaseClient, ids: string[]) {
  const result = new Map<string, RepRow>()
  if (!ids.length) return result
  const { data } = await db.from('research_reputation').select('*').in('user_id', [...new Set(ids)])
  for (const row of data ?? []) result.set(row.user_id, row)
  return result
}

export type OpenQuestion = { id: string; title: string; created_at: string }

export async function unanswered(db: SupabaseClient, excludeAuthor?: string) {
  let query = db.from('forum_listing').select('id,title,created_at', { count: 'exact' })
    .eq('kind', 'question').eq('answers', 0).is('replication_task', null)
  if (excludeAuthor) query = query.neq('author_id', excludeAuthor)
  const { data, count } = await query.order('created_at').order('id').limit(2)
  return data ? { items: data as OpenQuestion[], count: count ?? data.length } : null
}
