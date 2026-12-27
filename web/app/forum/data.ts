import { tryCreateAdminClient } from '@/lib/supabase/admin'
import { catalog, resolveResearch } from '@/lib/forum-research'
import { isArea, isId, type Entry, type Research } from '@/lib/forum'

type Params = Record<string, string | undefined>
type Database = NonNullable<ReturnType<typeof tryCreateAdminClient>>

async function ownVotes(db: Database, viewer: string | null, targets: string[]) {
  if (!viewer || !targets.length) return new Map<string, number>()
  const { data, error } = await db.from('forum_votes').select('target,value').eq('user_id', viewer).in('target', targets)
  if (error) throw error
  return new Map<string, number>(data.map(v => [v.target, v.value]))
}

async function researchList(db: Database, q: string) {
  const { data, error } = await db.from('forum_scores').select('target,score,votes').like('target', '/%')
    .order('score', { ascending: false }).limit(500)
  if (error) throw error
  const scores = new Map(data.map(row => [row.target, row]))
  const paperIds = data.filter(row => row.target.startsWith('/papers/')).map(row => row.target.slice(8)).filter(isId)
  const papers: Research[] = []
  for (let i = 0; i < paperIds.length; i += 80) {
    const rows = await db.from('papers').select('id,title').in('id', paperIds.slice(i, i + 80)).in('curation_status', ['approved', 'candidate'])
    if (rows.error) throw rows.error
    for (const p of rows.data) papers.push({ path: '/papers/' + p.id, title: p.title, kind: 'Paper' })
  }
  // The library hosts several experiments. Only individual items have a vote target.
  const ranked = [...catalog, ...papers].filter(r => r.kind !== 'Collection' && (r.title + ' ' + r.kind).toLowerCase().includes(q.toLowerCase()))
    .map(r => ({ ...r, score: Number(scores.get(r.path)?.score ?? 0), votes: Number(scores.get(r.path)?.votes ?? 0) }))
    .sort((a, b) => b.score - a.score || b.votes - a.votes)
  return ranked
}

export async function loadForum(db: Database, params: Params, viewer: string | null, admin: boolean) {
  const page = Math.max(1, Math.min(10000, Math.floor(Number(params.page)) || 1))
  const start = 15 * (page - 1)
  const q = params.q?.trim().slice(0, 100) ?? ''
  const area = isArea(params.area) ? params.area : null
  const room = isArea(params.room) ? params.room : null
  const view = room ? 'chat' : isId(params.thread) ? 'thread' : params.view === 'research' ? 'research'
    : params.view === 'following' && viewer ? 'following' : params.view === 'reports' && admin ? 'reports' : 'questions'
  const sort = params.sort === 'open' || params.sort === 'top' ? params.sort : 'latest'
  let research: Awaited<ReturnType<typeof researchList>> = []
  let entries: Entry[] = []
  let thread: Entry | null = null
  let more = false
  let openCount: number | null = null
  let accepted: Entry | null = null
  let highlighted: Entry | null = null
  let following = false
  if (view === 'research') {
    const all = await researchList(db, q)
    more = all.length > start + 15
    research = all.slice(start, start + 15)
  } else if (view === 'following') {
    const subscriptions = await db.from('forum_subscriptions').select('question_id')
      .eq('user_id', viewer).order('created_at', { ascending: false }).order('question_id').range(start, start + 15)
    if (subscriptions.error) throw subscriptions.error
    more = subscriptions.data.length > 15
    const ids = subscriptions.data.slice(0, 15).map(s => s.question_id)
    if (ids.length) {
      const questions = await db.from('forum_listing').select('*').eq('kind', 'question').in('id', ids)
      if (questions.error) throw questions.error
      entries = questions.data.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
    }
  } else if (view === 'reports') {
    const reports = await db.from('forum_reports').select('entry_id').order('created_at', { ascending: false }).limit(100)
    if (reports.error) throw reports.error
    const ids = [...new Set(reports.data.map(r => r.entry_id))]
    if (ids.length) {
      const rows = await db.from('forum_listing').select('*').in('id', ids)
      if (rows.error) throw rows.error
      entries = rows.data
    }
  } else if (view !== 'chat') {
    const open = view === 'questions' && sort === 'open'
    let query = db.from('forum_listing').select('*', open ? { count: 'exact' } : {})
    if (view === 'thread') {
      const question = await db.from('forum_listing').select('*').eq('id', params.thread).eq('kind', 'question').maybeSingle()
      if (question.error) throw question.error
      if (!question.data) return null
      thread = question.data as Entry
      if (viewer) {
        const subscription = await db.from('forum_subscriptions').select('question_id')
          .eq('user_id', viewer).eq('question_id', thread.id).maybeSingle()
        if (subscription.error) throw subscription.error
        following = !!subscription.data
      }
      query = query.eq('parent_id', thread.id)
      // Inbox links must still work when an answer has slipped below page one.
      if (isId(params.answer) && params.answer !== thread.accepted_id && page === 1) {
        const reply = await db.from('forum_listing').select('*').eq('id', params.answer).eq('parent_id', thread.id).maybeSingle()
        if (reply.error) throw reply.error
        highlighted = reply.data
      }
      if (thread.accepted_id) {
        const reply = await db.from('forum_listing').select('*').eq('id', thread.accepted_id).eq('parent_id', thread.id).maybeSingle()
        if (reply.error) throw reply.error
        accepted = reply.data
        query = query.neq('id', thread.accepted_id)
      }
    } else {
      query = query.eq('kind', 'question')
      if (area) query = query.eq('area', area)
      if (params.research) query = query.eq('subject', params.research)
      if (q) query = query.ilike('title', '%' + q.replace(/[\\%_]/g, '\\$&') + '%')
      if (open) query = query.eq('answers', 0).is('replication_task', null)
    }
    if (view === 'thread' || sort === 'top') query = query.order('score', { ascending: false })
    const rows = await query.order('created_at', { ascending: open }).order('id').range(start, start + 15)
    if (open) openCount = rows.count
    if (rows.error) throw rows.error
    more = rows.data.length > 15
    entries = rows.data.slice(0, 15)
    if (highlighted && !entries.some(e => e.id === highlighted?.id)) entries.unshift(highlighted)
    if (accepted && page === 1) entries.unshift(accepted)
  }
  const path = thread?.subject ?? (view === 'questions' ? params.research : null)
  const subject = path ? await resolveResearch(db, path) : null
  if (path && !subject && !thread) return null
  const targets = [...entries.map(e => e.id), ...research.map(r => r.path)]
  if (thread) targets.push(thread.id)
  if (subject) targets.push(subject.path)
  const mine = await ownVotes(db, viewer, targets)
  const score = subject ? await db.from('forum_scores').select('score').eq('target', subject.path).maybeSingle() : null
  if (score?.error) throw score.error
  const [reviews, ownReview] = thread?.replication_task ? await Promise.all([
    db.from('replication_reviews').select('matched,different,blocked').eq('id',thread.id).single(),
    viewer ? db.from('forum_entries').select('id').eq('parent_id',thread.id)
      .eq('author_id',viewer).not('review_outcome','is',null).maybeSingle() : null,
  ]) : [null, null]
  const labels = new Map(catalog.map(r => [r.path, r.title]))
  return { view, openCount, q, area, room, page, sort, following, subject, subjectScore: score?.data?.score ?? 0, entries,
    mine, research, thread, more, labels,
    counts: reviews?.data, ownReview: ownReview?.data?.id,
    canReview: !!viewer && !!reviews?.data && viewer !== thread?.author_id && !ownReview?.data && !ownReview?.error }
}
