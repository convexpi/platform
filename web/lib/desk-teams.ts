import { paperFor } from './replication-citations'
import { tasks, teamLink, type Task } from './replication-teams'

export type TeamStep = { title: string; detail: string; href: string }
type Membership = { subject: string; task: Task }
type Result = { id: string; subject: string; replication_task: Task; reviews: number; different: number; blocked: number }

export function teamSteps(memberships: Membership[], findings: Result[], pending?: Pick<Result, 'id'|'subject'>): TeamStep[] {
  const steps: TeamStep[] = []
  for (const member of memberships) {
    const { subject, task } = member
    const paper = paperFor(subject.split('/').at(-1) ?? '')
    if (!paper) continue
    const result = findings.find(r => r.subject === subject && r.replication_task === task)
    if (!result) {
      steps.push({ title: paper.authors + ' · ' + tasks[task], detail: 'Resume your team task', href: teamLink(subject) })
    } else {
      const detail = result.different ? 'Compare different results' : result.blocked ? 'Help a reviewer finish'
        : result.reviews ? 'Read the reviews' : 'Waiting for a first review'
      steps.push({ title: paper.authors + ' · Your finding', detail, href: '/forum?thread=' + result.id })
    }
  }
  const result = steps.slice(0, 2)
  if (pending) {
    const study = paperFor(pending.subject.split('/').at(-1) ?? '')
    if (study) result.push({
      title: study.authors + ' · Review a finding', detail: 'Be the first to check another member’s work',
      href: '/forum?thread=' + pending.id,
    })
  }
  return result
}
