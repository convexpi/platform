import Link from 'next/link'
import type { Entry } from '@/lib/forum'

export function Byline({ entry }: { entry: Pick<Entry, 'username' | 'created_at'> }) {
  const stamp = new Date(entry.created_at).toLocaleString('en-GB', {
    timeZone: 'UTC', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
  return <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
    {entry.username ? <Link className="text-teal-800 font-medium break-all hover:underline"
      href={'/profile/' + encodeURIComponent(entry.username)}>@{entry.username}</Link> : 'Member'}
    <time dateTime={entry.created_at}>{stamp} UTC</time>
  </div>
}

export function Message({ body }: { body: string }) {
  return <p className="whitespace-pre-wrap [overflow-wrap:anywhere] leading-relaxed text-sm">
    {body.split(/(https:\/\/[^\s<>"]+)/g).map((chunk, i) => i % 2 === 0 ? chunk :
      <a key={i} className="underline text-teal-800" href={chunk} rel="noopener noreferrer nofollow ugc" target="_blank">{chunk}</a>)}
  </p>
}
