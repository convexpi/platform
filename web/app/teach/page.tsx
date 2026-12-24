import Link from 'next/link'
import type { Metadata } from 'next'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Teach with ConvexPi',
  description: 'Teach overfitting with a printable two-strategy comparison, a classroom exercise and a follow-up investigation of trading dates.',
}

const files = '/course/mission-1'

export default function TeachPage() {
  return (
    <div className="container mx-auto max-w-4xl px-4 py-12">
      <header className="max-w-2xl mb-8">
        <p className="text-xs font-semibold tracking-widest text-primary uppercase mb-3">For instructors · Mission 1</p>
        <h1 className="text-3xl font-bold tracking-tight mb-3">Teach with ConvexPi</h1>
        <p className="text-lg leading-relaxed text-muted-foreground">
          Will the winner of a 600-strategy search beat a simpler rule on unseen data?
          Ask students to predict the outcome, compare two frozen portfolios and design a fairer test.
        </p>
      </header>

      <section className="rounded-xl border bg-card p-5 sm:p-7 mb-10" aria-labelledby="kit">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold" id="kit">The Overfitting Game</h2>
          <span className="text-xs font-medium rounded-full bg-muted px-3 py-1">Course kit · v1</span>
        </div>
        <div className="grid sm:grid-cols-2 gap-6 my-5 text-sm leading-relaxed">
          <div>
            <h3 className="font-semibold mb-1">Share with students</h3>
            <p className="text-muted-foreground mb-3">
              The packet includes a printable assignment, Python notebook, practice results,
              answer sheets and the industry timing exercise.
            </p>
            <a href={files + '/student.zip'} download className={cn(buttonVariants())}>Student packet · ZIP</a>
          </div>
          <div>
            <h3 className="font-semibold mb-1">Keep for discussion</h3>
            <p className="text-muted-foreground mb-3">
              Plan the lesson, score the explanation with a 100-point rubric and use the worked
              example after students hand in their predictions.
            </p>
            <a href={files + '/instructor.pdf'} className={cn(buttonVariants({ variant: 'outline' }))}>Instructor guide · PDF</a>
          </div>
        </div>
        <p className="border-t pt-4 text-sm leading-relaxed">
          <strong>No accounts or software?</strong> Print the{' '}
          <a className="underline underline-offset-4" href={files + '/assignment.pdf'}>assignment and sample report</a>.
          Hand out page one first. Keep page two covered until everyone has recorded a prediction.
        </p>
      </section>

      <div className="grid gap-9 md:grid-cols-[1.65fr_1fr]">
        <section aria-labelledby="class">
          <h2 id="class" className="text-xl font-semibold mb-5">Run the lesson offline</h2>
          <ol className="space-y-5 text-sm leading-relaxed">
            {[
              ['Set up the lesson', 'Share the student packet or print the assignment. Keep the worked example and the second page of the report out of view until students record their predictions.'],
              ['Freeze one choice', 'Keep SEND = False in the notebook. Record the search size, prediction and expected cost of trading before Part 6. Ask each student to choose one strategy and explain why.'],
              ['Review the reasoning', 'Reveal the practice report. Compare the score changes and use the instructor rubric to assess the explanations. Use the paper report if the notebook is unavailable.'],
            ].map(([title, detail], index) => (
              <li key={title} className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold">{index + 1}</span>
                <div><h3 className="font-semibold mb-1">{title}</h3><p className="text-muted-foreground">{detail}</p></div>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/classroom/new" className={cn(buttonVariants())}>Create a classroom</Link>
            <Link href="/dashboard" className={cn(buttonVariants({ variant: 'outline' }))}>Go to dashboard</Link>
          </div>
        </section>
        <aside className="rounded-xl bg-muted/50 p-5 self-start">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">Research follow-up · 15–20 min</p>
          <h2 className="font-semibold text-lg">When does the trade happen?</h2>
          <p className="text-sm text-muted-foreground leading-relaxed my-3">
            Two implementations use the same industry rankings. Ask students to trace the short
            positions on May 1, 2000 and decide which rule trades on the intended date.
          </p>
          <Link href="/research/timing" className="text-sm font-medium underline underline-offset-4">Open the timing exercise →</Link>
          <div className="border-t mt-5 pt-4 flex flex-col gap-3 text-sm">
            <Link href="/research">Explore the research library →</Link>
            <Link href="/curriculum">Browse all nine missions →</Link>
            <Link href="/sdks">Practice in Python, R or Julia →</Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
