'use server'

import { createClient } from '@/lib/supabase/server'
import { isAdmin, tryCreateAdminClient } from '@/lib/supabase/admin'
import { isArea, isId, type Command, type Vote } from '@/lib/forum'
import { resolveResearch } from '@/lib/forum-research'
import { isOutcome } from '@/lib/replication-review'
import { RateLimiter } from '@/lib/rate-limit'
import { questionForWeek } from '@/lib/weekly-question'

const limiter = new RateLimiter({ maxRequests: 60 })
const invalid = { error: 'Check the text and selected discussion, then try again.' }
const unavailable = { error: 'The community service is unavailable. Please try again.' }
const missing = { error: 'This discussion is no longer available. Refresh to see the latest posts.' }
const denied = { error: 'You don’t have permission to make this change.' }

type Result = { error?: string; id?: string; vote?: Vote; existing?: string }

function text(value: unknown, max: number, min = 1) {
  if (typeof value !== 'string') return null
  const clean = value.trim()
  return clean.length >= min && clean.length <= max ? clean : null
}

export async function participate(cmd: Command): Promise<Result> {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) return { error: 'Sign in to participate.' }
  if (!limiter.check(user.id).ok) return { error: 'Please wait a minute before trying again.' }
  const db = tryCreateAdminClient()
  if (!db) return unavailable
  if (!cmd || typeof cmd !== 'object') return invalid
  const uid = user.id
  const admin = isAdmin(uid)
  if (cmd.type === 'vote') {
    const { target, value } = cmd
    if (!text(target, 512) || ![-1, 0, 1].includes(value)) return invalid
    const entry_id = isId(target) ? target : null
    if (entry_id) {
      const { data } = await db.from('forum_entries').select('kind,author_id').eq('id', entry_id).maybeSingle()
      if (!data || data.kind === 'chat') return missing
      if (data.author_id === uid) return { error: 'You can’t vote on your own post.' }
    } else {
      const item = await resolveResearch(db, target)
      if (!item || item.kind === 'Collection') return invalid
    }
    const votes = db.from('forum_votes')
    const { error } = value === 0
      ? await votes.delete().eq('target', target).eq('user_id', uid)
      : await votes.upsert({ user_id: uid, entry_id, target, value }, { onConflict: 'user_id,target' })
    if (error) return unavailable
    const total = await db.from('forum_scores').select('score').eq('target', target).maybeSingle()
    return total.error ? unavailable : { vote: { score: total.data?.score ?? 0, mine: value } }
  }

  if (cmd.type === 'weekly' || cmd.type === 'question' || cmd.type === 'answer' || cmd.type === 'chat') {
    const body = text(cmd.body, cmd.type === 'chat' ? 800 : 4000)
    if (!body) return invalid
    const row: Record<string, string> = { kind: cmd.type, author_id: uid, body }
    if (cmd.type === 'weekly') {
      const item = questionForWeek(cmd.week, new Date())
      if (!item) return invalid
      Object.assign(row, { id: item.thread, kind: 'question', area: 'research', subject: item.path, title: item.question })
    } else if (cmd.type === 'answer') {
      if (!isId(cmd.parent)) return invalid
      const { data } = await db.from('forum_entries').select('area,author_id,replication_task').eq('id', cmd.parent).eq('kind', 'question').maybeSingle()
      if (!data) return missing
      if (cmd.outcome !== undefined) {
        if (!data.replication_task || !isOutcome(cmd.outcome)) return invalid
        if (data.author_id === uid) return { error: 'Another member needs to review your result.' }
        if (body.length < 30) return { error: 'Include your steps and evidence in at least 30 characters.' }
        row.review_outcome = cmd.outcome
      }
      row.parent_id = cmd.parent
      row.area = data.area
    } else {
      if (!isArea(cmd.area)) return invalid
      row.area = cmd.area
      if (cmd.type === 'question') {
        const title = text(cmd.title, 160, 8)
        if (!title) return { error: 'Give your question a title of 8 to 160 characters.' }
        row.title = title
        if (cmd.subject !== null) {
          if (!text(cmd.subject, 512) || !await resolveResearch(db, cmd.subject)) return invalid
          row.subject = cmd.subject
        }
      }
    }
    const { data, error } = await db.from('forum_entries').insert(row).select('id').single()
    if (error?.code === '23505' && cmd.type === 'weekly') return { existing: row.id }
    if (error?.code === '23505' && row.review_outcome)
      return { error: 'You already reviewed this result. Refresh to see your review.' }
    if (error?.message.includes('forum_rate_limit')) return { error: 'Please wait a minute before posting again.' }
    return error ? unavailable : { id: data.id }
  }

  if (!isId(cmd.id)) return invalid
  const { data: entry } = await db.from('forum_entries').select('author_id,parent_id,kind').eq('id', cmd.id).maybeSingle()
  if (!entry) return missing
  if (cmd.type === 'follow' || cmd.type === 'unfollow') {
    if (entry.kind !== 'question') return invalid
    const key = { user_id: uid, question_id: cmd.id }
    const subscriptions = db.from('forum_subscriptions')
    const { error } = cmd.type === 'follow'
      ? await subscriptions.upsert(key, { onConflict: 'user_id,question_id', ignoreDuplicates: true })
      : await subscriptions.delete().match(key)
    return error ? unavailable : {}
  }
  if (cmd.type === 'accept' || cmd.type === 'unaccept') {
    if (entry.kind !== 'answer') return invalid
    let update = db.from('forum_entries').update({ accepted_id: cmd.type === 'accept' ? cmd.id : null })
      .eq('id', entry.parent_id).eq('author_id', uid).eq('kind', 'question')
    if (cmd.type === 'unaccept') update = update.eq('accepted_id', cmd.id)
    const { data, error } = await update.select('id')
    return error ? unavailable : data?.length ? {} : denied
  }
  if (cmd.type === 'remove') {
    if (entry.author_id !== uid && !admin) return denied
    if (!admin && entry.kind === 'question') {
      const replies = await db.from('forum_entries').select('id').eq('parent_id', cmd.id).limit(1)
      if (replies.error || replies.data.length) return { error: 'Questions with answers need moderator review before removal.' }
    }
    const { error } = await db.from('forum_entries').delete().eq('id', cmd.id)
    return error ? unavailable : {}
  }
  if (cmd.type === 'report' && entry.author_id !== uid) {
    const { error } = await db.from('forum_reports').upsert({ reporter_id: uid, entry_id: cmd.id },
      { onConflict: 'entry_id,reporter_id', ignoreDuplicates: true })
    return error ? unavailable : {}
  }
  if (cmd.type === 'dismiss' && admin) {
    const { error } = await db.from('forum_reports').delete().eq('entry_id', cmd.id)
    return error ? unavailable : {}
  }
  return denied
}

// Static study pages can fetch the tally after hydration without caching a reader's vote.
export async function researchTally(path: string) {
  const db = tryCreateAdminClient()
  if (!db || !text(path, 512)) return null
  const item = await resolveResearch(db, path)
  if (!item) return null
  const { data: { user } } = await (await createClient()).auth.getUser()
  const [score, mine, questions] = await Promise.all([
    db.from('forum_scores').select('score').eq('target', path).maybeSingle(),
    user ? db.from('forum_votes').select('value').eq('user_id', user.id).eq('target', path).maybeSingle() : { data: null, error: null },
    db.from('forum_entries').select('id,title', { count: 'exact' }).eq('subject', path).eq('kind','question')
      .order('created_at', {ascending:false}).limit(3),
  ])
  if (score.error || mine.error || questions.error) return null
  return { score: score.data?.score ?? 0, mine: mine.data?.value ?? 0, signedIn: !!user, questions: questions.count ?? 0, recent: questions.data, item }
}
