import { type ReviewCounts } from '@/lib/replication-review'

export function ReviewSummary({ counts }: { counts: ReviewCounts }) {
  const { matched, different, blocked } = counts
  if (!matched && !different && !blocked) return <span className="text-sm font-medium text-teal-800">Awaiting a first review</span>
  return <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
    <span className="text-teal-800">{matched} matched</span>
    <span className={different ? 'text-amber-900' : 'text-muted-foreground'}>{different} differed</span>
    <span className="text-muted-foreground">{blocked} couldn’t finish</span>
  </span>
}
