export const tasks = {
  baseline: 'Reproduce the baseline',
  inputs: 'Check the inputs',
  stress: 'Test an assumption',
}
export type Task = keyof typeof tasks
export function isTask(value: unknown): value is Task {
  return typeof value === 'string' && Object.hasOwn(tasks, value)
}
export function teamLink(subject: string) {
  return '/teams?study=' + encodeURIComponent(subject.slice('/replications/'.length))
}
export type Activity = {
  id: string; created_at: string; username: string; title: string; subject: string | null
  thread_id: string | null; kind: 'question' | 'answer' | 'project' | 'result'
  accepted: boolean | null; slug: string | null; reason: string
}
export function activityHref(row: Activity) {
  if (row.kind === 'project') return '/projects/' + encodeURIComponent(row.slug!)
  return '/forum?thread=' + row.thread_id + (row.kind === 'answer' ? '&answer=' + row.id + '#entry-' + row.id : '')
}
