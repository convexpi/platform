import { validForumReturn } from './forum'
import { classroomDestination } from './classroom'

export function loginDestination(next: string | null) {
  if (next === '/community' || next === '/community/activity' || next === '/teams' ||
    (next && /^\/teams\?study=[a-z0-9_]{1,90}(?:&check=years)?$/.test(next))) return next
  if (next && /^\/challenge\?study=[a-z0-9_]{1,90}#discussion$/.test(next)) return next
  if (next === '/dashboard' || next === '/notifications') return next
  if (next && validForumReturn(next)) return next
  return classroomDestination(next) ?? '/'
}
