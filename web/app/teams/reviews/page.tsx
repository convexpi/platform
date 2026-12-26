import Link from 'next/link'
import { tryCreateAdminClient } from '@/lib/supabase/admin'
import { ReviewSummary } from '@/components/forum/review-counts'
import { weeklyChallenge } from '@/lib/community-challenge'
import { paperFor } from '@/lib/replication-citations'
import { deskDate } from '@/lib/research-desk'
import { tasks, teamLink, type Task } from '@/lib/replication-teams'

export const metadata = { title: 'Replication reviews — ConvexPi' }
const filters = { pending: 'Awaiting review', different: 'Differences', blocked: 'Blocked runs', all: 'All results' }
const link = 'text-sm font-medium text-teal-800 hover:underline'

export default async function Reviews({ searchParams }: { searchParams: Promise<{ view?: string; page?: string }> }) {
  const params = await searchParams
  const view = typeof params.view === 'string' && Object.hasOwn(filters, params.view) ? params.view : 'pending'
  const page = Math.min(10000, Math.max(1, Math.floor(Number(params.page)) || 1))
  const start = (page-1)*15
  const challenge = weeklyChallenge(new Date())
  const db = tryCreateAdminClient()
  let query = db?.from('replication_reviews').select('id,username,subject,title,created_at,replication_task,matched,different,blocked')
  if (view === 'pending') query = query?.eq('reviews',0)
  if (view === 'different' || view === 'blocked') query = query?.gt(view,0)
  const rows = await query?.order('created_at',{ ascending: view === 'pending' }).order('id').range(start,start+15)
  return <main className="max-w-5xl mx-auto px-4 sm:px-7 py-10">
    <Link href="/teams" className={link}>← Replication teams</Link>
    <h1 className="font-serif text-5xl my-4">Replication reviews</h1>
    <p className="max-w-2xl text-muted-foreground leading-relaxed">Pick a finding, retrace the steps and share what happened. You can review a result without joining the team.</p>
    <nav className="flex flex-wrap gap-x-6 gap-y-2 border-b mt-6" aria-label="Review filters">
      {Object.entries(filters).map(([key,title]) => <Link className="py-2 text-sm border-b-2 border-transparent aria-[current=page]:font-semibold aria-[current=page]:border-brand-gold"
        key={key} href={'/teams/reviews?view='+key} aria-current={view===key?'page':undefined}>{title}</Link>)}
    </nav>
    <div className="grid md:grid-cols-[minmax(0,1fr)_270px] gap-8 mt-6 items-start">
      <section aria-label="Replication results">
        {!rows?.data ? <p role="alert">Couldn’t load the results. Try again shortly.</p> :
          !rows.data.length ? <div className="border rounded-xl bg-card p-6">
            <h2 className="font-serif text-2xl">{view==='pending' ? 'No results waiting for a first review' : 'No results in this view'}</h2>
            <p className="my-3 text-sm">Give someone a result to check. Compare two years in your browser or run the study notebook.</p>
            <Link className={link + ' block mb-2'} href="/challenge">Try this week’s challenge →</Link>
            <Link href={teamLink(challenge.path)} className={link}>{challenge.question} →</Link>
          </div> : rows.data.slice(0,15).map(row => {
            const paper = paperFor(row.subject.slice('/replications/'.length))
            return <article key={row.id} className="mb-5 pb-5 border-b break-words">
              <Link href={teamLink(row.subject)} className={link}>{paper?.authors} · {tasks[row.replication_task as Task]}</Link>
              <h2 className="font-serif text-2xl mt-2"><Link className="hover:underline" href={'/forum?thread='+row.id}>{row.title} →</Link></h2>
              <p className="text-xs my-3 text-muted-foreground">{row.username && <Link className="hover:underline" href={'/profile/'+encodeURIComponent(row.username)}>@{row.username} · </Link>}{deskDate(row.created_at)}</p>
              <ReviewSummary counts={row}/>
            </article>
          })}
        <div className="mt-4 flex gap-6">
          {page>1 && <Link className={link} href={'/teams/reviews?view='+view+'&page='+(page-1)}>← Previous</Link>}
          {(rows?.data?.length ?? 0)>15 && <Link className={link} href={'/teams/reviews?view='+view+'&page='+(page+1)}>Next →</Link>}
        </div>
      </section>
      <aside className="rounded-xl bg-brand-navy text-white p-5">
        <h2 className="font-serif text-2xl mb-3">What to report</h2>
        <ol className="text-sm leading-relaxed space-y-3">
          <li><strong className="text-[#edd097]">Matched</strong> · State the value you got and the precision you checked.</li>
          <li><strong className="text-[#edd097]">Different result</strong> · Compare values and identify the first step that diverged.</li>
          <li><strong className="text-[#edd097]">Couldn’t finish</strong> · Name the missing input or error so another reader can help.</li>
        </ol>
        <p className="border-t border-white/20 mt-5 pt-4 text-sm text-white/80">Counts reflect member reports. A finding may have both matches and differences.</p>
      </aside>
    </div>
  </main>
}
