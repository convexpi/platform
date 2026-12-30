import type { Outcome } from './replication-review'
import type { Task } from './replication-teams'

export const areas = {
  start: { label: 'Getting started', prompt: 'New to finance or coding? Ask about your first experiment.' },
  research: { label: 'Papers & replications', prompt: 'Compare results, check assumptions and share a replication.' },
  code: { label: 'Data & code', prompt: 'Find a dataset or work through a Python, R or Julia problem.' },
  competition: { label: 'Competitions', prompt: 'Discuss evaluation methods and the latest standings.' },
}
export type Area = keyof typeof areas
export const areaKeys = Object.keys(areas) as Area[]
export function isArea(input: unknown): input is Area {
  return typeof input === 'string' && Object.hasOwn(areas, input)
}
export function isId(input: unknown): input is string {
  return typeof input === 'string' && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(input)
}

export type Vote = { score: number; mine: number }
export type Entry = {
  id: string; kind: 'question' | 'answer' | 'chat'; title: string | null; body: string
  author_id: string; username: string | null; area: Area; created_at: string
  subject: string | null; parent_id: string | null; accepted_id: string | null
  score: number; answers: number; replication_task?: Task | null; review_outcome?: Outcome | null
}
export type Research = { path: string; title: string; kind: string }
export type Command =
  | { type: 'weekly'; week: string; body: string }
  | { type: 'vote'; target: string; value: number }
  | { type: 'question'; area: Area; title: string; body: string; subject: string | null }
  | { type: 'answer'; parent: string; body: string; outcome?: Outcome }
  | { type: 'chat'; area: Area; body: string }
  | { type: 'follow' | 'unfollow' | 'accept' | 'unaccept' | 'remove' | 'report' | 'dismiss'; id: string }

export function discussion(path: string) {
  return '/forum?research=' + encodeURIComponent(path)
}

export function forumReturn(path: string) {
  return '/login?next=' + encodeURIComponent(path)
}

export function validForumReturn(path: string) {
  if (path === '/forum') return true
  if (!path.startsWith('/forum?') || path.length > 640 || /[\s\\#]/.test(path)) return false
  const params = [...new URLSearchParams(path.slice(7))]
  if (params.length === 2) {
    const [[key, subject], [draft, id]] = params
    return key === 'research' && draft === 'draft' && isId(id) &&
      (subject === '/research' || /^\/(research|replications|papers|blog)\/[\w-]+$/.test(subject)) &&
      path === discussion(subject) + '&draft=' + id
  }
  if (params.length !== 1) return false
  const [key, value] = params[0]
  if (key === 'week') return /^\d{4}-\d{2}-\d{2}$/.test(value) && path === '/forum?week=' + value
  if (key === 'thread') return isId(value)
  if (key === 'room' || key === 'area') return isArea(value)
  if (key === 'research') return value === '/research' || /^\/(research|replications|papers|blog)\/[\w.-]+$/.test(value)
  return key === 'view' && (value === 'research' || value === 'following')
}
