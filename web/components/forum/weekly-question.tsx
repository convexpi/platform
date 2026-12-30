import Link from 'next/link'
import { MessageCircle } from 'lucide-react'
import { tryCreateAdminClient } from '@/lib/supabase/admin'
import { deskDate } from '@/lib/research-desk'
import { weeklyQuestion, type WeeklyQuestion } from '@/lib/weekly-question'

async function activity(item: WeeklyQuestion) {
  try {
    const db = tryCreateAdminClient()
    if (!db) return null
    const { data, error } = await db.from('forum_listing').select('answers')
      .eq('id', item.thread).eq('kind', 'question').maybeSingle()
    if (error) return null
    return data ? Number(data.answers) + 1 : 0
  } catch { return null }
}

export async function WeeklyQuestionCard({ now, compact = false }: { now: Date; compact?: boolean }) {
  const item = weeklyQuestion(now)
  const posts = await activity(item)
  return <section aria-label="Question of the week" className={compact
    ? 'mb-6 border border-l-4 border-l-brand-gold rounded-lg bg-card' : 'bg-brand-navy text-white'}>
    <div className={'flex flex-wrap gap-x-8 gap-y-5 items-center ' + (compact ? 'px-5 py-4' : 'container mx-auto px-4 py-8 lg:py-10')}>
      <div className="flex-1 basis-96">
        <p className={'flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs ' + (compact ? 'text-teal-800' : 'text-[#edd097]')}>
          <span className="font-semibold tracking-[0.14em] uppercase">Question of the week</span>
          <time dateTime={item.weekOf}>Week of {deskDate(item.weekOf)}</time>
        </p>
        <h2 className={'mt-2 font-serif leading-tight text-balance ' + (compact ? 'text-2xl' : 'text-3xl sm:text-4xl')}>
          <Link className="hover:underline underline-offset-4" href={item.href}>{item.question}</Link>
        </h2>
      </div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <div>
          <p className={'text-xs mb-1 ' + (compact ? 'text-muted-foreground' : 'text-white/80')}>{item.label} · Gross Sharpe</p>
          <div className="flex items-center gap-3 text-xs tabular-nums">
            <span>Full sample <strong className="text-base ml-1">{item.baseline}</strong></span>
            <span className={'border-l pl-3 ' + (compact ? '' : 'border-white/30')}>Without {item.year} <strong className="text-base ml-1">{item.omitted}</strong></span>
          </div>
          <Link href={item.chart} className={'inline-block mt-1 text-sm font-medium hover:underline ' + (compact ? 'text-teal-800' : 'text-[#edd097]')}>Test another year →</Link>
        </div>
        <Link href={item.href} className={'inline-flex items-center justify-center gap-2 rounded-md px-4 py-3 text-sm font-medium ' +
          (compact ? 'bg-teal-800 text-white hover:bg-teal-900' : 'bg-[#edd097] text-brand-navy hover:bg-amber-100')}>
          <MessageCircle size={16} aria-hidden/>
          {posts === 0 ? 'Start the discussion' : posts === null ? 'View discussion' : 'Join discussion · ' + posts + (posts === 1 ? ' post' : ' posts')}
        </Link>
      </div>
    </div>
  </section>
}

export function WeeklyEvidence({ item }: { item: WeeklyQuestion }) {
  return <div className="space-y-3 text-sm leading-relaxed">
    <p className="font-medium text-teal-800">{item.label} · How the study works</p>
    <ol className="list-decimal pl-5 space-y-1 marker:text-teal-800">
      {item.steps.map(step => <li key={step}>{step}</li>)}
    </ol>
    <p>Across {item.count.toLocaleString('en-US')} {item.frequency} returns through {item.end}, the annualized gross Sharpe ratio was <strong>{item.baseline}</strong>.
      {' '}Leaving out {item.year} changed it to <strong>{item.omitted}</strong>, the biggest shift from removing any one year.</p>
    <details>
      <summary className="font-medium cursor-pointer">How to read the result</summary>
      <p className="mt-2">Gross Sharpe compares average returns with their variability before trading costs. Leaving out one year shows how sensitive that comparison is to the sample.</p>
      <p className="mt-2">{item.background}</p>
      <p className="mt-2">{item.scope}</p>
    </details>
    <p className="border-l-2 border-brand-gold pl-3">Would you draw the same conclusion with a different year left out? Share a result, a limitation or a test you’d try next.</p>
    <div className="flex gap-x-5 gap-y-2 flex-wrap text-teal-800 font-medium">
      <Link className="hover:underline" href={item.chart}>Test another year →</Link>
      <Link className="hover:underline" href={'/challenge?study=' + item.id}>Try the challenge →</Link>
      <a className="hover:underline" href={item.notebook} download>Download notebook ↓</a>
    </div>
  </div>
}
