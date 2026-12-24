import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const DEMO_SLUG = 'demo-fall-2026'
const COLAB_URL =
  'https://colab.research.google.com/github/convexpi/missions/blob/main/missions/mission_01_overfitting/notebook.ipynb'
const COLAB_URL_R = COLAB_URL.replace('/notebook.ipynb', '/notebook_r.ipynb')
const COLAB_URL_JULIA = COLAB_URL.replace('/notebook.ipynb', '/notebook_julia.ipynb')

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-5">
      <div className="flex-none">
        <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
          {number}
        </div>
      </div>
      <div className="min-w-0 flex-1 pb-10">
        <h2 className="text-lg font-semibold mb-2">{title}</h2>
        {children}
      </div>
    </div>
  )
}

export default function GettingStarted() {
  return (
    <div className="container mx-auto px-4 py-16 max-w-2xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-3">Your first Lab strategy</h1>
        <p className="text-muted-foreground text-lg">
          Start with practice data. Join your assigned room when you are ready for a grade.
        </p>
      </div>

      <div className="mb-10 grid sm:grid-cols-2 gap-3 text-sm">
        <Link href="/classroom/join" className="rounded-lg border px-4 py-3 hover:bg-muted/30 transition-colors">
          <div className="font-medium text-foreground">Have a class join code?</div>
          <div className="text-muted-foreground text-xs">Join your classroom →</div>
        </Link>
        <Link href="/teach" className="rounded-lg border px-4 py-3 hover:bg-muted/30 transition-colors">
          <div className="font-medium text-foreground">Teaching a course?</div>
          <div className="text-muted-foreground text-xs">See the instructor guide →</div>
        </Link>
      </div>

      <div className="flex flex-col">
        <Step number={1} title="Understand the core idea (2 minutes)">
          <p className="text-muted-foreground mb-3">
            Choose what to test.
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground mb-3">
            <li>
              <span className="text-foreground font-medium">The Lab</span> — write a strategy in Python,
              R or Julia. The grader measures its risk-adjusted performance on hidden data
              using the out-of-sample (OOS) Sharpe ratio. One score can reflect luck.
              Its sign alone cannot tell you whether the strategy will work again.
            </li>
            <li>
              <span className="text-foreground font-medium">The Arena</span> — write a trading agent
              that places orders on a live limit-order book. Compete against other agents in real time.
            </li>
          </ul>
          <p className="text-sm text-muted-foreground">Start with the Lab. The Arena comes later.</p>
        </Step>

        <Step number={2} title="Run Mission 1 in Colab (15 minutes)">
          <p className="text-muted-foreground text-sm mb-4">
            In Mission 1, compare a strategy chosen from many trials with a simpler rule.
            Before opening the report, predict which will perform better on unseen data and write down why.
          </p>
          <a
            href={COLAB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ size: 'lg' }))}
          >
            Open Mission 1 in Colab
          </a>
          <p className="mt-3 text-sm text-muted-foreground">
            Prefer another language? Same mission, scored by the same engine:{' '}
            <a href={COLAB_URL_R} target="_blank" rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-foreground">R</a>
            {' · '}
            <a href={COLAB_URL_JULIA} target="_blank" rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-foreground">Julia</a>
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            For a local exercise without an account, run the{' '}
            <Link href="/sdks" className="underline underline-offset-4">practice examples</Link>.
          </p>
        </Step>

        <Step number={3} title="Create an account">
          <p className="text-muted-foreground text-sm mb-4">
            You need an account to submit strategies and appear on the leaderboard.
          </p>
          <Link href="/signup" className={cn(buttonVariants({ variant: 'outline' }))}>
            Create a free account
          </Link>
          <p className="mt-2 text-xs text-muted-foreground">
            Already have one?{' '}
            <Link href="/login" className="underline underline-offset-4">Log in</Link>
          </p>
        </Step>

        <Step number={4} title="Choose where to submit">
          <p className="text-muted-foreground text-sm mb-3">
            For class credit, use your instructor’s room. For an independent attempt, check
            the public demo below. Select the matching language, paste your strategy
            in the editor and confirm the destination. Save the report link while grading runs.
          </p>
          <Card className="mb-4 bg-muted/40">
            <CardContent className="pt-4 pb-3">
              <pre className="text-xs overflow-x-auto">{`import numpy as np

class MyStrategy:
    def on_day(self, day, features, prices, portfolio):
        sig = features.get('mom_1m', np.zeros(len(prices)))
        sig = np.nan_to_num(sig)
        total = np.abs(sig).sum()
        return sig / total if total > 0 else np.zeros(len(prices))`}</pre>
            </CardContent>
          </Card>
          <Link href="/classroom/join" className={cn(buttonVariants(), 'mr-3 mb-2')}>Join your classroom</Link>
          <Link href={`/compete/${DEMO_SLUG}`} className={cn(buttonVariants({ variant: 'outline' }))}>
            Check the public demo
          </Link>
        </Step>

        <Step number={5} title="Read your report">
          <p className="text-muted-foreground text-sm mb-4">
            Compare your in-sample and out-of-sample Sharpe. Did the result match your prediction?
            Use your own room’s standings to compare scores from the same grading window.
          </p>
          <Link
            href={`/compete/${DEMO_SLUG}/leaderboard`}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            View public demo standings
          </Link>
          <p className="mt-3 text-sm text-muted-foreground">
            Return to your submission history for the saved report. Then try the{' '}
            <Link href="/research/timing" className="underline underline-offset-4">research timing exercise</Link>
            {' '}to see how using information too early changes a result.
          </p>
        </Step>
      </div>

      <div className="mt-4 pt-8 border-t">
        <h2 className="text-base font-semibold mb-3">What next?</h2>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <Link href="/compete" className="p-3 rounded-lg border hover:bg-muted/30 transition-colors">
            <div className="font-medium mb-1">Browse competitions</div>
            <div className="text-muted-foreground text-xs">All active and past competitions</div>
          </Link>
          <a
            href="https://colab.research.google.com/github/convexpi/missions/blob/main/missions/mission_02_marketmaker/notebook.ipynb"
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-lg border hover:bg-muted/30 transition-colors"
          >
            <div className="font-medium mb-1">Mission 2: Market maker</div>
            <div className="text-muted-foreground text-xs">Build an inventory-aware agent</div>
          </a>
        </div>
      </div>
    </div>
  )
}
