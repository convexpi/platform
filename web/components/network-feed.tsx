import Link from 'next/link'
import { activityHref, teamLink, type Activity } from '@/lib/replication-teams'
import { deskDate } from '@/lib/research-desk'

const verbs = { question:'asked', answer:'answered', project:'published a project', result:'posted a replication result' }
export function NetworkFeed({ rows }: { rows: Activity[] | null }) {
  if (!rows) return <p role="status" className="text-sm py-3">Activity couldn’t load. Refresh to try again.</p>
  if (!rows.length) return <p className="text-sm text-muted-foreground py-3">New posts from people, questions and replication teams you follow will appear here.</p>
  return <ol className="divide-y">{rows.map(row => <li key={row.id} className="py-4 break-words">
    <div className="flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted-foreground">
      <Link href={'/profile/'+encodeURIComponent(row.username)} className="font-semibold text-teal-800 hover:underline">@{row.username}</Link>
      <span>{verbs[row.kind]}{row.accepted && ' · Accepted answer'}</span>
      <time dateTime={row.created_at} className="ml-auto">{deskDate(row.created_at)}</time>
    </div>
    <Link href={activityHref(row)} className="block font-medium my-1 hover:underline">{row.title} →</Link>
    {row.reason==='Team' && row.subject ? <Link href={teamLink(row.subject)} className="text-xs text-teal-800 hover:underline">Your replication team →</Link>
      : <span className="text-xs text-muted-foreground">{row.reason}</span>}
  </li>)}</ol>
}
