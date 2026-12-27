import Link from 'next/link'
import type { Credit } from '@/lib/recognition'
import { outcomes } from '@/lib/replication-review'
import { badgesFor, TIER_STYLE, type RepRow } from '@/lib/reputation'

export function Recognition({ row }: { row?: RepRow }) {
  if (!row) return null
  const badge = badgesFor(row)[0]
  if (!badge && !row.reputation) return null
  return <Link href="/contributors#rules" className="inline-flex gap-2 items-center text-xs text-muted-foreground hover:underline">
    {row.reputation > 0 && <span>{row.reputation.toLocaleString('en-US')} rep</span>}
    {badge && <span title={badge.desc} className={'px-2 py-0.5 text-[11px] rounded-full ring-1 ' + TIER_STYLE[badge.tier]}>{badge.label}</span>}
  </Link>
}

export function CreditList({ items, showAuthors = false }: { items: Credit[]; showAuthors?: boolean }) {
  return <ul className="divide-y">
    {items.map(item => <li key={item.answer_id} className="py-3">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs text-muted-foreground">
        {showAuthors && (item.username ? <Link href={'/profile/' + encodeURIComponent(item.username)} className="font-medium text-teal-800 hover:underline break-all">@{item.username}</Link> : 'Member')}
        {item.review_outcome && <span>Review · {outcomes[item.review_outcome]}</span>}
        {item.points > 0 && <span>{item.points === 5 ? 'Accepted answer' : 'Community pick'} · +{item.points} rep</span>}
      </div>
      <Link className="block mt-1 text-sm font-medium hover:underline [overflow-wrap:anywhere]"
        href={'/forum?thread=' + item.thread_id + '&answer=' + item.answer_id + '#entry-' + item.answer_id}>{item.title} →</Link>
    </li>)}
  </ul>
}
