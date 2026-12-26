import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { tryCreateAdminClient } from '@/lib/supabase/admin'
import { discussion, forumReturn } from '@/lib/forum'
import { paperFor, studyNames } from '@/lib/replication-citations'
import { weeklyChallenge } from '@/lib/community-challenge'
import { teamLink, tasks, type Task } from '@/lib/replication-teams'
import { BaselineCheck } from '@/components/forum/baseline'
import { ReviewSummary } from '@/components/forum/review-counts'
import { windowChallenge } from '@/lib/window-challenge'
import { TeamControls } from './controls'

export const metadata = { title: 'Replication teams — ConvexPi' }
const link = 'text-sm font-medium text-teal-800 hover:underline'
const card = 'border bg-card rounded-xl p-5 min-w-0'
export default async function Teams({ searchParams }: { searchParams: Promise<{ study?: string; check?: string }> }) {
  const week = weeklyChallenge(new Date())
  const params = await searchParams
  const study = params.study ?? week.id
  const paper = typeof study === 'string' && paperFor(study)
  if (!paper) notFound()
  const subject = '/replications/' + study
  const draft = params.check === 'years' ? windowChallenge(study)?.evidence : undefined
  const destination = teamLink(subject) + (draft ? '&check=years' : '')
  const { data: { user } } = await (await createClient()).auth.getUser()
  const db = tryCreateAdminClient()
  const [members, reports, mine] = db ? await Promise.all([
    db.from('replication_members').select('user_id,task').eq('subject', subject).order('joined_at'),
    db.from('replication_reviews').select('id,title,author_id,replication_task,matched,different,blocked').eq('subject', subject)
      .order('created_at',{ ascending:false }),
    user ? db.from('replication_members').select('subject,task').eq('user_id',user.id) : null,
  ]) : []
  const roster = members?.data ?? []
  const results = reports?.data ?? []
  const current = mine?.data?.find(m => m.subject === subject)?.task as Task | undefined
  const ids = [...new Set([...roster.map(m=>m.user_id), ...results.slice(0,12).map(r=>r.author_id)])].slice(0,100)
  const people = db && ids.length ? await db.from('profiles').select('id,username').in('id',ids) : null
  const names = new Map(people?.data?.map(p=>[p.id,p.username]))
  function author(id: string) {
    const name = names.get(id)
    return name ? <Link className={link + ' break-all'} href={'/profile/'+encodeURIComponent(name)}>@{name}</Link> : 'Member'
  }
  const prompts = { baseline: paper.steps.join('. ') + '.', inputs: paper.scope + ' Check the dates, coverage and exclusions.', stress: paper.test }
  return <main className="max-w-6xl mx-auto px-4 sm:px-7 py-10">
    <div className="flex flex-wrap items-center gap-3 justify-between mb-6">
      <Link href="/teams" className={link}>Replication teams · Weekly challenge →</Link>
      <form className="flex gap-2 max-w-full min-w-0">
        <select key={study} aria-label="Choose study" name="study" defaultValue={study} className="border rounded-md text-sm bg-card py-2 px-2 min-w-0 max-w-sm">
          {studyNames.map(id => <option value={id} key={id}>{paperFor(id)!.authors} · {paperFor(id)!.question}</option>)}
        </select>
        <button className={link}>Open</button>
      </form>
    </div>
    <header className="rounded-xl p-6 sm:p-8 bg-brand-navy text-white">
      <p className="text-xs tracking-widest uppercase text-[#edd097]">{study===week.id ? 'This week · ' : ''}{paper.authors}</p>
      <h1 className="font-serif text-4xl sm:text-5xl mt-3 max-w-3xl">{paper.question}</h1>
      <div className="flex flex-wrap gap-x-6 gap-y-2 mt-5 text-sm font-medium">
        <Link href={'/challenge?study='+study}>Try the browser challenge →</Link>
        <Link href={subject}>Read the study →</Link><a href={'/research/notebooks/'+study+'.ipynb'} download>Download notebook ↓</a>
        <Link href={discussion(subject)}>Study discussion →</Link>
        <Link href="/teams/reviews">Review queue →</Link>
      </div>
    </header>
    {(!members || members.error || reports?.error || mine?.error) ? <p role="alert" className="mt-5">Team activity couldn’t load. Please try again.</p> :
    <div className="mt-6 grid lg:grid-cols-[minmax(0,1fr)_355px] gap-6 items-start">
      <section>
        <h2 className="font-serif text-3xl mb-4">Work together</h2>
        <div className="grid gap-3">{(Object.keys(tasks) as Task[]).map((task,i) => {
          const team = roster.filter(m=>m.task===task)
          const findings = results.filter(r=>r.replication_task===task)
          return <article className={card + (task===current?' border-teal-700':'')} key={task}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-serif text-2xl">{i+1}. {tasks[task]}</h3>
              <span className="text-teal-800 text-xs font-semibold shrink-0">{findings.length ? findings.length+' posted' : team.length ? 'In progress' : 'Open'}</span>
            </div>
            <p className="text-sm leading-relaxed my-2 text-muted-foreground">{prompts[task]}</p>
            {task==='baseline' && <div className="my-3"><BaselineCheck study={study}/></div>}
            <div className="flex flex-wrap gap-3">{team.slice(0,8).map(m=><span key={m.user_id}>{author(m.user_id)}</span>)}{team.length>8 && '+'+(team.length-8)}</div>
          </article>
        })}</div>
        <h2 className="font-serif text-3xl mt-7 mb-2">Results for review</h2>
        {!results.length && <p className="text-sm text-muted-foreground">No results yet. Share a discrepancy or confirm a calculation.</p>}
        {results.slice(0,12).map(r=><div key={r.id} className="py-3 border-b text-sm break-words">
          <Link className="font-medium hover:underline" href={'/forum?thread='+r.id}>{r.title} →</Link>
          <div className="text-muted-foreground mt-1">{author(r.author_id)} · {tasks[r.replication_task as Task]}</div>
          <div className="mt-1"><ReviewSummary counts={r}/></div>
        </div>)}
        <Link href={discussion(subject)} className={link + ' block mt-4'}>All posts and replies →</Link>
      </section>
      <aside className={card + (draft ? ' max-lg:order-first' : '')}>
        <h2 className="font-serif text-2xl">{roster.length} {roster.length===1?'member':'members'} · {new Set(results.map(r=>r.replication_task)).size}/3 checks posted</h2>
        {draft && <div className="mt-4 space-y-2 text-sm">
          <h3 className="font-semibold text-teal-800">Your window comparison</h3>
          <p>{current ? 'The evidence is ready to edit. Add a finding in your own words.' :
            'Join to prepare a finding. The numbers will be filled in for you.'} Nothing is posted automatically.</p>
          {!current && <details><summary className="cursor-pointer">Preview evidence</summary>
            <pre className="mt-2 text-xs bg-secondary whitespace-pre-wrap break-words p-3 rounded">{draft}</pre></details>}
          <Link className={link} href={teamLink(subject)}>Start without these numbers →</Link>
        </div>}
        {user ? <TeamControls key={study+(current ?? '')+!!draft} study={study} current={current} draft={draft}/> :
          <Link href={forumReturn(destination)} className={link + ' block mt-4'}>Sign in to join this team →</Link>}
        <div className="mt-5 pt-4 border-t grid gap-3">
          {mine?.data?.filter(row=>row.subject!==subject).map(row=><Link className={link} key={row.subject} href={teamLink(row.subject)}>
            My team · {paperFor(row.subject.split('/').pop())?.authors} →</Link>)}
          <Link href="/community?view=teams" className={link}>Find collaborators →</Link>
          <Link href="/forum?room=research" className={link}>Papers chat room →</Link>
        </div>
      </aside>
    </div>}
  </main>
}
