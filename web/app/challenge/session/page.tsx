import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { weeklyChallenge } from '@/lib/community-challenge'
import { paperFor, studyNames } from '@/lib/replication-citations'
import { notes } from '@/lib/replication-notes'
import { windowChallenge } from '@/lib/window-challenge'
import { StudyPicker } from '../study-picker'
import { Guide } from './guide'
import { Invitation } from './invitation'

export const metadata = {
  title: 'Host a research session — ConvexPi',
  description: 'Run a 15-minute group exercise with a shareable challenge, timed discussion prompts and open replication data.',
}

export default async function Session({ searchParams }: { searchParams: Promise<{ study?: string }> }) {
  const id = (await searchParams).study
  if (id === undefined) redirect('/challenge/session?study=' + weeklyChallenge(new Date()).id)
  const paper = typeof id === 'string' && paperFor(id)
  const run = paper && windowChallenge(id)
  if (!paper || !run) notFound()
  const participant = '/challenge?study=' + id
  return <main className="mx-auto max-w-6xl px-4 sm:px-7 py-8 md:py-11">
    <div className="flex flex-wrap gap-4 items-center justify-between mb-6">
      <Link href={participant} className="text-sm font-medium text-teal-800 hover:underline">← Participant view</Link>
      <a href="#invite" className="lg:hidden text-sm font-medium text-teal-800 hover:underline">QR &amp; invite ↓</a>
      <StudyPicker id={id} session/>
    </div>
    <div className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
      <Guide key={id} run={run} question={paper.question} prompt={notes[id].question}/>
      <Invitation sheet={studyNames.indexOf(id) + 1} key={participant} id={id} label={run.label} participant={participant}/>
    </div>
  </main>
}
