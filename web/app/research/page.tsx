import { Suspense } from 'react'
import { AttemptStudy } from './attempt-study'
import { StudyExplorer } from './study-explorer'
import Link from 'next/link'
import type { Metadata } from 'next'
import { FACTORS, CATEGORY_LABELS, OOS_SURVIVAL_LABELS, type Factor } from '@/lib/research-data'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Research Library — ConvexPi',
  description: 'Rebuild four portfolios, compare 16 replications over matching months, and investigate nine factor questions with downloadable data and Python.',
}

function FactorCard({ factor }: { factor: Factor }) {
  const survival = OOS_SURVIVAL_LABELS[factor.oasSurvival]
  const turnoverLabel = { low: 'Low', medium: 'Medium', high: 'High', 'very-high': 'Very high' }[factor.characteristics.turnover]
  const capacityLabel = { large: 'Large-cap', medium: 'Mid-cap', small: 'Small-cap' }[factor.characteristics.capacity]

  return (
    <Link href={`/research/${factor.slug}`}
      className="group block rounded-xl border bg-card hover:border-primary/40 hover:shadow-sm transition-all p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
            {factor.name}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">{CATEGORY_LABELS[factor.category]}</p>
        </div>
        <span className={`shrink-0 text-xs font-medium px-2 py-0.5 rounded-full border ${survival.color}`}>
          {survival.label.replace(' OOS survival', '').replace(' OOS evidence', '')}
        </span>
      </div>

      <p className="text-sm text-muted-foreground leading-relaxed mb-4 line-clamp-2">
        {factor.tagline}
      </p>

      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground border-t pt-3">
        <span>
          <span className="text-foreground font-medium">IS Sharpe</span>{' '}
          {factor.characteristics.typicalISSharpe}
        </span>
        <span>
          <span className="text-foreground font-medium">OOS Sharpe</span>{' '}
          {factor.characteristics.typicalOOSSharpe}
        </span>
        <span>
          <span className="text-foreground font-medium">Turnover</span>{' '}
          {turnoverLabel}
        </span>
        <span>
          <span className="text-foreground font-medium">Capacity</span>{' '}
          {capacityLabel}
        </span>
      </div>
    </Link>
  )
}

async function TopicSurveys() {
  const db = await createClient()
  const { data: surveyRows } = await db.from('surveys')
    .select('slug, title, summary').eq('status', 'published').order('title')
  const surveys = (surveyRows ?? []) as { slug: string; title: string; summary: string | null }[]
  if (!surveys.length) return null
  return (
    <section className="mb-12">
      <h2 className="text-xs font-semibold tracking-widest text-muted-foreground uppercase mb-4">Topic surveys</h2>
      <div className="grid md:grid-cols-2 gap-4">
        {surveys.map(s => (
          <Link key={s.slug} href={`/surveys/${s.slug}`}
            className="group block rounded-xl border bg-card hover:border-primary/40 hover:shadow-sm transition-all p-5">
            <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">{s.title}</h3>
            {s.summary && <p className="text-sm text-muted-foreground leading-snug mt-1 line-clamp-2">{s.summary}</p>}
          </Link>
        ))}
      </div>
      <p className="text-xs text-muted-foreground mt-3">
        Surveys synthesize the paper-wiki library into a narrative per topic. The factor cards above are the quick reference.
      </p>
    </section>
  )
}

export default async function ResearchPage({ searchParams }: {
  searchParams: Promise<{ study?: string }>
}) {
  const { study } = await searchParams
  const categories = [...new Set(FACTORS.map(f => f.category))]

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl">

      <header className="mb-7">
        <p className="text-xs font-semibold tracking-[0.18em] text-teal-800 uppercase mb-3">Research library</p>
        <h1 className="text-5xl sm:text-6xl font-serif mb-3">What survived publication?</h1>
        <p className="max-w-2xl text-muted-foreground leading-relaxed">
          Reconstruct four long–short portfolios from historical data. Move the sample split,
          inspect trading costs and check the calculation in Python.
        </p>
        <nav aria-label="Research sections" className="flex gap-x-5 gap-y-2 flex-wrap mt-4 text-sm font-medium">
          <Link href="/research/publication">Before and after publication →</Link>
          <Link href="/research/compare">Compare strategies →</Link>
          <Link href="/research/timing">Timing exercise →</Link>
          <a href="#attempts">Repeated attempts ↓</a>
          <a href="#papers">Paper exercises ↓</a>
          <a href="#guides">Factor guides ↓</a>
          <Link href="/blog">Blog →</Link>
          <Link href="/papers">Paper library →</Link>
          <Link href="/replications">Replications →</Link>
          <Link href="/anomalies">Anomaly tracker →</Link>
        </nav>
      </header>
      <StudyExplorer key={study} initial={study} />
      <section className="mb-10 border-y py-7">
        <p className="text-xs uppercase font-semibold tracking-widest text-teal-800">Compare replications</p>
        <h2 className="font-serif text-3xl mt-2">Can two strategies move together and earn different returns?</h2>
        <p className="text-sm leading-relaxed mt-3 max-w-2xl text-muted-foreground">
          From January 2020 through October 2026, the book-to-market and earnings-yield spreads had a monthly
          correlation of 0.84. One had a positive average return and the other a negative one.
          Check which was which, then move the start back to 1993.
        </p>
        <div className="mt-4 flex flex-wrap gap-5 text-sm font-medium">
          <Link className="underline underline-offset-4 text-teal-800"
            href="/research/compare?a=fama_french_hml&b=basu_earnings_yield&start=2020&end=2026">Check the value comparison →</Link>
          <Link className="hover:underline" href="/research/compare">Pair any two of 16 strategies →</Link>
          <Link className="hover:underline" href="/replications/fama_french_hml">Read the value study and test individual years →</Link>
        </div>
      </section>
      <AttemptStudy />
      <section id="papers" className="mb-12 scroll-mt-24">
        <h2 className="font-serif text-3xl">Paper exercises</h2>
        <p className="mt-2 mb-5 text-sm text-muted-foreground">Check one calculation from each paper in your browser or download the Python code.</p>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ['false-discoveries', 'Chen · Table 1', 'Do the rounded inputs reproduce all nine bounds?'],
            ['reversal-timing', 'Baldi-Lanfranchi et al. · Appendix C', 'Which daily moves can a monthly test capture?'],
            ['earnings-clock', 'Koijen and Levy · Table 7', 'How much does the rulebook explain?'],
          ].map(([slug, source, question]) => (
            <Link key={slug} href={'/research/' + slug} className="border rounded-xl bg-card p-5 hover:border-teal-800">
              <p className="text-xs font-medium text-teal-800">{source}</p>
              <h3 className="font-serif text-2xl mt-2">{question} →</h3>
            </Link>
          ))}
        </div>
        <p className="mt-4 text-sm">
          <a className="text-teal-800 underline underline-offset-4" href="/research/three-paper-checks.ipynb" download>
            Download all three exercises as a Jupyter notebook
          </a>
          <span className="text-muted-foreground"> · Runs offline with Python 3</span>
        </p>
      </section>

      <h2 id="guides" className="font-serif text-3xl scroll-mt-24">Factor guides</h2>
      <p className="text-sm mt-2 mb-4 text-muted-foreground">Each guide includes a question to test, related measurements and papers. The ratings and typical ranges below are editorial summaries. Individual studies use different samples.</p>
      <div className="flex flex-wrap gap-2 mb-10">
        {Object.entries(OOS_SURVIVAL_LABELS).map(([key, { label, color }]) => (
          <span key={key} className={`text-xs font-medium px-2.5 py-1 rounded-full border ${color}`}>
            {label}
          </span>
        ))}
      </div>

      {/* Factor grid by category */}
      {categories.map(cat => {
        const catFactors = FACTORS.filter(f => f.category === cat)
        return (
          <section key={cat} className="mb-12">
            <h2 className="text-xs font-semibold tracking-widest text-muted-foreground uppercase mb-4">
              {CATEGORY_LABELS[cat]}
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {catFactors.map(f => <FactorCard key={f.slug} factor={f} />)}
            </div>
          </section>
        )
      })}

      <Suspense fallback={<p role="status" className="text-sm mb-8">Loading topic surveys…</p>}>
        <TopicSurveys />
      </Suspense>

      {/* Reading list intro */}
      <section className="border-t pt-10 mt-4">
        <h2 className="text-lg font-semibold mb-2">Where to go next</h2>
        <div className="grid md:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-lg bg-muted/40 border">
            <p className="font-medium mb-1">Anomaly Graveyard</p>
            <p className="text-muted-foreground text-xs mb-3">
              Pre- and post-publication Sharpe ratios for canonical anomalies, with live sparklines.
            </p>
            <Link href="/anomalies" className="text-xs text-primary underline underline-offset-4">
              Browse anomalies →
            </Link>
          </div>
          <div className="p-4 rounded-lg bg-muted/40 border">
            <p className="font-medium mb-1">Run Mission 1</p>
            <p className="text-muted-foreground text-xs mb-3">
              Build a momentum strategy, watch it overfit in-sample, then fix it out-of-sample.
            </p>
            <Link href="/getting-started" className="text-xs text-primary underline underline-offset-4">
              Get started →
            </Link>
          </div>
          <div className="p-4 rounded-lg bg-muted/40 border">
            <p className="font-medium mb-1">Compete</p>
            <p className="text-muted-foreground text-xs mb-3">
              Submit a strategy and measure its OOS Sharpe against a held-out market.
            </p>
            <Link href="/compete" className="text-xs text-primary underline underline-offset-4">
              View competitions →
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
