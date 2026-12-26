import { paperFor, studyNames } from './replication-citations'

// All readers see the same paper from Monday at 00:00 UTC. Use the same
// discussion URL if an experiment comes around again in a later cycle.
export function weeklyChallenge(date: Date) {
  const day = 86_400_000
  const monday = Date.UTC(2026, 11, 21)
  const week = Math.floor((date.getTime() - monday) / (7 * day))
  const id = studyNames[(week % studyNames.length + studyNames.length) % studyNames.length]
  const paper = paperFor(id)!
  return {
    weekOf: new Date(monday + week * 7 * day).toISOString().slice(0, 10),
    id, path: '/replications/' + id, question: paper.question, test: paper.test,
    notebook: '/research/notebooks/' + id + '.ipynb',
  }
}
