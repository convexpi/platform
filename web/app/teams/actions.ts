'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { tryCreateAdminClient } from '@/lib/supabase/admin'
import { isTask, tasks } from '@/lib/replication-teams'
import { paperFor } from '@/lib/replication-citations'
import { RateLimiter } from '@/lib/rate-limit'

const limiter = new RateLimiter({ maxRequests: 30 })

export async function collaborate(form: FormData): Promise<{ error?: string; thread?: string }> {
  const { data: { user } } = await (await createClient()).auth.getUser()
  const db = tryCreateAdminClient()
  if (!user || !db) return { error: 'Sign in again to update this project.' }
  if (!limiter.check(user.id).ok) return { error: 'Please wait a minute before trying again.' }
  const study = form.get('study')
  const task = form.get('task')
  const action = form.get('action')
  const paper = typeof study === 'string' && paperFor(study)
  if (!paper || !isTask(task)) return { error: 'Choose a study and a task.' }
  const subject = '/replications/' + study
  const member = { subject, user_id: user.id }
  if (action === 'publish') {
    const finding = form.get('finding')
    const evidence = form.get('evidence')
    if (typeof finding !== 'string' || finding.trim().length < 8 || finding.length > 100 ||
        typeof evidence !== 'string' || evidence.trim().length < 30 || evidence.length > 3500)
      return { error: 'Write a finding of 8–100 characters and include at least 30 characters of evidence.' }
    const { data, error } = await db.from('forum_entries').insert({
      kind: 'question', area: 'research', author_id: user.id, subject, replication_task: task,
      title: 'Replication · ' + finding.trim(), body: tasks[task] + ' · ' + paper.authors + '\n\n' + evidence.trim(),
    }).select('id').single()
    if (error?.message.includes('task_changed')) return { error: 'Your task changed. Reload before posting.' }
    if (error?.message.includes('forum_rate_limit')) return { error: 'Please wait a minute before posting again.' }
    if (error || !data) return { error: 'Couldn’t confirm publication. Check the discussion before retrying.' }
    revalidatePath('/teams')
    return { thread: data.id }
  }
  if (action !== 'join' && action !== 'leave') return { error: 'Choose a team action.' }
  const { error } = action === 'leave'
    ? await db.from('replication_members').delete().match(member)
    : await db.from('replication_members').upsert({ ...member, task }, { onConflict: 'subject,user_id' })
  if (error) return { error: 'Couldn’t update your membership. Try again.' }
  revalidatePath('/teams')
  return {}
}
