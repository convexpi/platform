import { createClient } from '@/lib/supabase/client'
import type { DeskVisit } from '@/lib/desk-briefing'

const table = 'research_desk_visits'

// Compare the version read by the server on every write. Returning to a stale
// browser tab must not move the account's comparison point backwards.
export async function recordVisit(userId: string, visit: DeskVisit) {
  const { previousAt, ...row } = visit
  const visits = createClient().from(table)
  const result = previousAt
    ? await visits.update(row).eq('user_id', userId).eq('seen_at', previousAt).select('seen_at')
    : await visits.insert({ user_id: userId, ...row }).select('seen_at')
  return !result.error && result.data?.length === 1
}

export async function dismissBriefing(userId: string, visit: DeskVisit) {
  const { data, error } = await createClient().from(table)
    .update({ baseline: visit.latest }).eq('user_id', userId).eq('seen_at', visit.seen_at).select('seen_at')
  return !error && data?.length === 1
}
