import { DiscoveryBound, EarningsFit, ReversalClock } from './paper-exercises'
import type { Article } from '@/lib/blog'
import { YearTest } from '@/app/replications/[name]/year-test'
import archive from '@/public/research/study-results.json'
import attempts from '@/public/research/attempts.json'

const years = archive.studies.fama_french_hml.years.filter(y => y.year >= 2010 && y.year <= 2025)

// The index shows the same 16 returns as the interactive article.
function AnnualBars() {
  const peak = Math.max(...years.map(y => Math.abs(y.compounded)))
  return <figure className="rounded-xl bg-brand-navy px-5 py-6 sm:p-8 text-white">
    <figcaption className="flex flex-wrap justify-between gap-x-4 text-sm">
      <span>Value spread</span><span className="text-slate-300">Annual gross return</span>
    </figcaption>
    <div className="relative flex h-48 sm:h-56 gap-1.5 my-4" aria-hidden="true">
      <div className="absolute inset-x-0 top-1/2 h-px bg-white/45" />
      {years.map(y => {
        const size = Math.abs(y.compounded) / peak * 39
        const gain = y.compounded > 0
        return <div className="flex-1 relative" key={y.year}>
          <div className={gain ? 'absolute w-full bg-teal-300' : 'absolute w-full bg-orange-300'}
            style={{ top: (gain ? 50 - size : 50) + '%', height: size + '%' }} />
          {y.year === 2020 && <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-medium text-orange-200">2020 · −30.5%</span>}
        </div>
      })}
    </div>
    <div aria-hidden="true" className="border-t border-white/25 pt-3 flex justify-between text-xs tabular-nums text-slate-300">
      <span>2010</span><span>2015</span><span>2020</span><span>2025</span>
    </div>
    <p className="sr-only">Annual compound spread from 2010 through 2025. The largest decline was 30.5% in 2020.</p>
  </figure>
}

export function Figure({ kind, preview = false, source }: { kind: Article['figure']; preview?: boolean; source?: string }) {
  if (kind === 'discoveries' && preview) return <figure className="rounded-xl bg-brand-navy p-6 sm:p-8 text-white">
    <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
      <span className="font-serif text-3xl">200 signals pass</span>
      <span className="text-sm text-slate-300">1,000 tests · 5% threshold</span>
    </figcaption>
    <div className="my-6 grid grid-cols-[repeat(20,1fr)] gap-1.5 sm:gap-2" aria-hidden="true">
      {Array.from({ length: 200 }, (_, i) =>
        <span key={i} className={'aspect-square rounded-full ' + (i < 50 ? 'bg-orange-300' : 'bg-teal-300')} />)}
    </div>
    <p className="text-sm leading-relaxed text-slate-200"><span className="text-orange-200 font-semibold">50 expected by chance</span> if all 1,000 signals were null. Each dot represents one passing test.</p>
  </figure>
  if (kind === 'discoveries') return <DiscoveryBound source={source} />
  if (kind === 'reversals') return preview ? null : <ReversalClock source={source} />
  if (kind === 'earnings') return preview ? null : <EarningsFit source={source} />
  if (kind === 'value') return preview ? <AnnualBars /> : <>
    <p className="mb-3 text-sm font-medium text-teal-800">Book-to-market · January 2010 through December 2025</p>
    <YearTest source={source} years={years} name="value-2010-2025" periods={252} end="2025-12-31" />
  </>
  if (kind === 'attempts') return <figure className="rounded-xl border bg-card p-5 sm:p-7">
    <figcaption className="text-sm font-medium mb-5">Mean Sharpe gain from choosing the best of five</figcaption>
    {Object.entries(attempts.scores).map(([label, sets]) => {
      const gain = sets.reduce((sum, s) => sum + (Math.max(...s) - s[0]), 0) / sets.length
      return <div className="grid grid-cols-[7rem_1fr_3rem] items-center gap-3 text-sm mt-3" key={label}>
        <span>{label}</span>
        <div className="h-3 bg-secondary"><div className="bg-teal-700 h-full" style={{ width: gain * 100 + '%' }} /></div>
        <span className="text-right tabular-nums">{gain.toFixed(3)}</span>
      </div>
    })}
    <p className="mt-5 text-sm text-muted-foreground">200 sets of portfolios on one simulated market. Each bar starts at zero.</p>
  </figure>
  if (kind === 'timing') return <figure className="rounded-xl border bg-card p-4 sm:p-7">
    <table className="w-full text-sm tabular-nums">
      <caption className="text-left mb-4 font-medium">Which ranking did the portfolio use?</caption>
      <thead><tr className="text-left text-muted-foreground">
        <th scope="col">Session in 2000</th><th scope="col">Monthly shift</th><th scope="col">Next session</th>
      </tr></thead>
      <tbody>{[['May 1', 'Mar 31', 'Apr 30'], ['May 31', 'Apr 30', 'Apr 30'], ['Jun 1', 'Apr 30', 'May 31']].map(([date, a, b]) =>
        <tr key={date} className="border-t"><th className="py-3 text-left font-medium" scope="row">{date}</th>
          <td>{a}</td><td className={a !== b ? 'text-teal-800 font-bold' : ''}>{b}</td>
        </tr>)}</tbody>
    </table>
    <figcaption className="mt-2 text-sm text-muted-foreground">The two rules agree on May 31. They disagree again the very next day.</figcaption>
  </figure>
  return null
}
