import type { Cohort } from '@/lib/types'

export type ClassroomWindow = Pick<Cohort, 'status' | 'start_date' | 'end_date'>

export function classroomWindow(room: ClassroomWindow, now = Date.now()) {
  const starts = room.start_date ? Date.parse(room.start_date) : -Infinity
  const ends = room.end_date ? Date.parse(room.end_date) : Infinity
  const expired = ends <= now
  const state = room.status === 'ended' || expired ? 'Closed'
    : room.status !== 'active' ? 'Upcoming' : starts > now ? 'Scheduled' : 'Open'
  const date = (ms: number) => new Date(ms).toLocaleString('en-US', {
    timeZone: 'UTC', dateStyle: 'medium', timeStyle: 'short',
  }) + ' UTC'
  const message = expired ? `Submissions closed on ${date(ends)}.`
    : state === 'Closed' ? 'The instructor has closed submissions.'
    : state === 'Upcoming' ? 'Students can join now. The instructor has not opened submissions yet.'
    : state === 'Scheduled' ? `Submissions open on ${date(starts)}.`
    : room.end_date ? `Submit before ${date(ends)}.` : 'Submissions are open with no deadline.'
  return { state, message, expired, canSubmit: state === 'Open' }
}

export function utcInput(date: string | null) {
  return date ? new Date(date).toISOString().slice(0, 16) : ''
}

export function parseWindow(start: string, end: string) {
  const parse = (value: string) => {
    if (!value) return null
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return undefined
    const date = new Date(value + ':00Z')
    return Number.isFinite(date.valueOf()) && utcInput(date.toISOString()) === value
      ? date.toISOString() : undefined
  }
  const start_date = parse(start)
  const end_date = parse(end)
  if (start_date === undefined || end_date === undefined) return { error: 'Enter valid UTC dates and times.' }
  if (start_date && end_date && start_date >= end_date) return { error: 'The deadline must be after the start.' }
  return { dates: { start_date, end_date } }
}

// Carry only known classroom paths through sign-in, sign-up and OAuth.
export function classroomDestination(next: string | null) {
  return next && /^\/classroom\/(?:join|new|[a-z0-9-]+(?:\/(?:join|members|submit|leaderboard))?)$/.test(next)
    ? next : null
}
