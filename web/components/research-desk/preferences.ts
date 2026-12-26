import { createClient } from '@/lib/supabase/client'
import type { Preferences } from '@/lib/research-desk'

// The caller supplies the account that rendered this tab. RLS also checks the
// current session, so an old tab cannot save items into a newly signed-in account.
export async function setPreference(userId: string, kind: keyof Preferences, value: string, add: boolean) {
  const db = createClient()
  const row = { user_id: userId, kind, value }
  const table = db.from('research_desk_preferences')
  if (add) {
    const { error } = await table.insert(row)
    if (error && error.code !== '23505') throw error
  } else {
    const { data, error } = await table.delete().match(row).select('value')
    if (error) throw error
    if (!data?.length) {
      const { data: { user } } = await db.auth.getUser()
      if (user?.id !== userId) throw new Error('Account changed')
    }
  }
}
