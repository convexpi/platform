import Link from 'next/link'
import { notFound } from 'next/navigation'
import { weeklyChallenge } from '@/lib/community-challenge'
import { paperFor, studyNames } from '@/lib/replication-citations'
import { notes } from '@/lib/replication-notes'
import { windowChallenge } from '@/lib/window-challenge'
import { discussion } from '@/lib/forum'
import { deskDate } from '@/lib/research-desk'
import { Experiment } from './experiment'

export const metadata = {
  title: 'Weekly research challenge — ConvexPi',
  description: 'Make a prediction, check it against saved returns and share a reproducible finding with a replication team.',
}
const link = 'text-sm font-medium text-teal-800 hover:underline'
export default async function Challenge({ searchParams }: { searchParams: Promise<{ study?: string }> }) {
  const weekly = weeklyChallenge(new Date())
  const id = (await searchParams).study ?? weekly.id
  const paper = typeof id === 'string' && paperFor(id)
  const exercise = paper && windowChallenge(id)
  if (!exercise || !paper) notFound()
  const path = '/replications/' + id
  return <main className="mx-auto max-w-6xl px-4 sm:px-7 py-8 md:py-11">
    <div className="flex flex-wrap gap-4 items-center justify-between mb-6">
      <Link href="/challenge" className={link}>{weekly.id === id ? 'Weekly challenge · ' + deskDate(weekly.weekOf) : '← This week’s challenge'}</Link>
      <form action="/challenge" className="flex items-center gap-3 max-w-full min-w-0">
        <select key={id} name="study" className="py-2 pl-3 pr-6 border rounded-lg bg-card text-sm min-w-0" defaultValue={id} aria-label="Choose a study">
          {studyNames.map(name => <option key={name} value={name}>{notes[name].label}</option>)}
        </select>
        <button className={link}>Open</button>
      </form>
    </div>
    <div className="grid lg:grid-cols-[minmax(0,1fr)_302px] gap-6 items-start">
      <Experiment key={id} run={exercise}/>
      <aside className="grid gap-5 min-w-0">
        <section className="p-5 rounded-xl border bg-card">
          <p className="text-xs text-teal-800 uppercase font-semibold tracking-widest">The study · {paper.authors}</p>
          <h2 className="mt-2 mb-3 font-serif text-2xl leading-tight">{paper.question}</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">{notes[id].method}</p>
          <div className="grid mt-4 gap-3">
            <Link className={link} href={path}>Read the study →</Link>
            <a className={link} href={'/research/notebooks/' + id + '.ipynb'} download>Download notebook ↓</a>
            {id === 'amihud_illiquidity' && <a className={link} download href="/research/amihud-review-kit.zip">Offline exercise kit · PDF + Python ↓</a>}
          </div>
        </section>
        <section className="border-l-2 border-brand-gold pl-4 text-sm">
          <h2 className="font-semibold mb-2">A question for the team</h2>
          <p className="leading-relaxed text-muted-foreground mb-3">{notes[id].question}</p>
          <Link className={link} href={discussion(path)}>Study discussion →</Link>
        </section>
        <p className="text-xs leading-relaxed text-muted-foreground">A new study appears every Monday at 00:00 UTC. Use the study menu to try any of the {studyNames.length} replications.</p>
      </aside>
    </div>
  </main>
}
