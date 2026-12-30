import Link from 'next/link'
import { discussion } from '@/lib/forum'
import type { weeklyChallenge } from '@/lib/community-challenge'
import { weekHref } from '@/lib/weekly-question'
import { deskDate } from '@/lib/research-desk'

export function CommunityChallenge({ selected, item }: { selected?: string; item: ReturnType<typeof weeklyChallenge> }) {
  const active = item.path === selected
  return <section className="bg-card rounded-lg border p-5" aria-label="Weekly replication challenge">
    <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-800">Weekly replication challenge</p>
    <p className="mt-1 text-xs text-muted-foreground">Week of {deskDate(item.weekOf)}</p>
    <h2 className="font-serif text-2xl leading-tight my-3">{item.question}</h2>
    <Link className="block mb-3 text-sm text-teal-800 font-semibold hover:underline" href={weekHref(item.weekOf)}>Weekly discussion →</Link>
    <p className="text-sm text-muted-foreground leading-relaxed">Which year matters more? Make a prediction and check it against the saved returns.</p>
    <Link className="block mt-3 text-sm text-teal-800 font-semibold hover:underline" href={'/challenge?study='+item.id}>Try it in your browser →</Link>
    <Link className="block mt-2 text-sm text-teal-800 font-medium hover:underline" href={'/challenge/session?study=' + item.id}>Host a 15-minute session →</Link>
    <details open={active} className="mt-3 text-sm">
      <summary className="cursor-pointer font-medium">Try a robustness check</summary>
      <p className="my-2 text-muted-foreground leading-relaxed">{item.test}</p>
      <p className="text-muted-foreground leading-relaxed">Some tests need additional data. Share your source, one change and what happened.</p>
    </details>
    <div className="grid gap-2 text-sm font-medium text-teal-800 mt-4">
      <Link className="hover:underline" href={item.path}>Read the study →</Link>
      <a className="hover:underline" href={item.notebook} download>Download notebook ↓</a>
      <Link className="hover:underline" href={'/teams?study=' + item.id}>Join the replication team →</Link>
      {!active && <Link className="hover:underline" href={discussion(item.path)}>Join the discussion →</Link>}
    </div>
  </section>
}
