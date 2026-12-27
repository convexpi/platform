import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { tryCreateAdminClient } from '@/lib/supabase/admin'
import { discussion } from '@/lib/forum'
import { notes } from '@/lib/replication-notes'
import { Composer } from '@/components/forum/interactions'

export async function StudyDiscussion({ id }: { id: string }) {
  const path = '/replications/' + id
  const db = tryCreateAdminClient()
  const [questions, auth] = await Promise.all([
    db?.from('forum_listing').select('id,title,answers').eq('kind', 'question').eq('subject', path)
      .order('created_at', { ascending: false }).limit(3),
    (await createClient()).auth.getUser(),
  ])
  const recent = questions?.data
  const prompt = notes[id].question
  return <div className="grid gap-4">
    <div className="flex justify-between flex-wrap items-baseline gap-2">
      <h2 className="font-serif text-2xl">Study discussion</h2>
      <Link className="text-sm font-medium text-teal-800 hover:underline" href={discussion(path)}>Open forum →</Link>
    </div>
    {recent?.length ? <ul className="divide-y border-y">
      {recent.map(q => <li key={q.id}>
        <Link className="flex items-baseline justify-between gap-3 py-3 text-sm font-medium text-teal-800 hover:underline" href={'/forum?thread=' + q.id}>
          <span className="[overflow-wrap:anywhere]">{q.title}</span>
          <span className="text-xs text-muted-foreground shrink-0">{q.answers} {q.answers === 1 ? 'answer' : 'answers'}</span>
        </Link>
      </li>)}
    </ul> : <div className="border-l-2 border-brand-gold pl-4">
      <p className="text-sm text-muted-foreground mb-1">{recent ? 'Start the discussion with a question like this' : 'Recent questions couldn’t load. Here’s a prompt to try.'}</p>
      <p>{prompt}</p>
    </div>}
    <p className="text-sm text-muted-foreground">Questions and replies are public across groups. Share what you tried and what you’re still wondering about.</p>
    <div><Composer area="research" subject={path} signedIn={!!auth.data.user} back={'/challenge?study=' + id + '#discussion'}
      initialTitle={recent?.length === 0 ? prompt : undefined}/></div>
  </div>
}
