import Link from 'next/link'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { QUESTIONS } from '@/lib/research-questions'
import { STUDIES } from '@/lib/studies'
import { compareLink, lessons } from '@/lib/replication-notes'
import type { Anomaly } from '../anomalies/anomaly-list'

export function FactorEvidence({ slug }: { slug: string }) {
  const inquiry = QUESTIONS[slug]
  const pair = lessons.find(l => l.guide === slug)
  if (!inquiry) return null
  const stats: { anomalies: Anomaly[]; updated_at: string } = JSON.parse(
    readFileSync(join(process.cwd(), 'public/anomaly-stats.json'), 'utf8'),
  )
  const rows = inquiry.signals.flatMap(id => {
    // Match the anomaly page's first matching record for shared slugs.
    const a = stats.anomalies.find(r => (r.slug ?? r.id) === id)
    return a ? [a] : []
  })
  return (
    <section className="mb-10 rounded-xl bg-card border p-5 sm:p-7">
      <p className="text-xs uppercase font-semibold tracking-widest text-teal-800">Research question</p>
      <h2 className="mt-2 font-serif text-3xl">{inquiry.question}</h2>
      <div className="grid sm:grid-cols-2 gap-4 mt-4 text-sm leading-relaxed">
        <p><strong>Test it. </strong>{inquiry.test}</p>
        <p className="text-muted-foreground"><strong className="text-foreground">Watch for bias. </strong>{inquiry.caution}</p>
      </div>
      <div className="overflow-x-auto mt-5">
        <table className="w-full text-left text-sm tabular-nums">
          <caption className="text-left font-medium mb-2">Related historical estimates · annualized Sharpe</caption>
          <thead className="text-muted-foreground text-xs">
            <tr><th className="py-2">Signal and source</th><th>Earlier sample</th><th>Later sample</th></tr>
          </thead>
          <tbody>{rows.map(a => (
            <tr key={a.id} className="border-t">
              <td className="py-3 pr-2"><Link className="underline underline-offset-4" href={`/anomalies/${a.slug ?? a.id}`}>{a.name}</Link>
                <div className="mt-1 text-xs text-muted-foreground">{a.source === 'french' ? 'Kenneth French' : 'Open Source Asset Pricing'}</div></td>
              <td className="pr-2">{a.is_sharpe.toFixed(2)}<div className="text-xs text-muted-foreground whitespace-nowrap">{a.is_period}</div></td>
              <td>{a.oos_sharpe.toFixed(2)}<div className="text-xs text-muted-foreground whitespace-nowrap">{a.oos_period}</div></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
        Tracker snapshot dated {stats.updated_at.slice(0, 10)}. Samples, definitions and publication dates vary.
        Each link opens the underlying record. These historical comparisons do not control for trading costs.
      </p>
      <div className="flex flex-wrap gap-4 mt-4">
        {inquiry.studies.map(id => <Link key={id} href={`/research?study=${id}#studies`} className="text-sm font-medium text-teal-800 hover:underline">
          Explore {STUDIES.find(s => s.id === id)?.title} →
        </Link>)}
        {pair && <Link href={compareLink(pair.a, pair.b)} className="text-sm font-medium hover:underline">Compare on the same dates →</Link>}
        <Link href="/replications" className="text-sm font-medium hover:underline">Replication library →</Link>
      </div>
    </section>
  )
}
