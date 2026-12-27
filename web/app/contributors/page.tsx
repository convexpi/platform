import Link from 'next/link'
import type { Metadata } from 'next'
import { tryCreateAdminClient } from '@/lib/supabase/admin'
import { recentCredits, unanswered } from '@/lib/recognition'
import { CreditList } from '@/components/forum/recognition'
import { Avatar } from '@/components/avatar'
import { badgesFor, TIER_STYLE, POINT_RULES, type RepRow } from '@/lib/reputation'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Contributors — ConvexPi',
  description:
    'Meet the people answering research questions, reviewing replication results and building ConvexPi in the open.',
}

interface Profile {
  id: string
  username: string | null
  display_name: string | null
  github_username: string | null
}

export default async function ContributorsPage() {
  const db = tryCreateAdminClient()
  if (!db) return <p className="p-10">Contributor activity couldn’t load. Try again shortly.</p>
  const [ranking, credits, open] = await Promise.all([
    db.from('research_reputation').select('*').gt('reputation', 0)
      .order('reputation', { ascending: false }).order('contributor').limit(101),
    recentCredits(db),
    unanswered(db),
  ])
  const all = (ranking.data ?? []) as RepRow[]
  const house = all.find(r => r.github_username?.toLowerCase() === 'convexpi')
  const rows = all.filter(r => r !== house).slice(0,100)
  const userIds = rows.map(r => r.user_id).filter(Boolean) as string[]
  const profiles = userIds.length ? await db.from('profiles').select('id,username,display_name,github_username').in('id',userIds) : null
  const byId = new Map((profiles?.data as Profile[] ?? []).map(p => [p.id, p]))
  const link = 'text-sm font-medium text-teal-800 hover:underline'

  function display(r: RepRow): { name: string; username: string | null; gh: string | null } {
    const p = r.user_id ? byId.get(r.user_id) : null
    if (p) return { name: p.display_name || p.username || p.github_username || 'Researcher', username: p.username, gh: p.github_username }
    return { name: r.github_username ?? 'Researcher', username: null, gh: r.github_username }
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-widest text-teal-800 uppercase mb-3">Open-source finance</p>
        <h1 className="font-serif text-5xl mb-3">Contributors</h1>
        <p className="text-muted-foreground leading-relaxed max-w-2xl">Meet the people who explain a result, check a notebook or find a flaw. Open an answer to see the evidence behind it.</p>
      </header>
      <div className="grid md:grid-cols-2 gap-4 mb-8">
        <section className="rounded-xl p-5 bg-brand-navy text-white min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#edd097]">Answer a question</p>
          <h2 className="font-serif text-3xl mt-3 mb-2">{open?.count ? open.count + (open.count===1 ? ' unanswered question' : ' unanswered questions') : 'Help a researcher'}</h2>
          {open?.items.length ? <div className="divide-y divide-white/20">
            {open.items.map(item => <Link className="block py-2 text-sm hover:underline [overflow-wrap:anywhere]" key={item.id} href={'/forum?thread='+item.id}>{item.title} →</Link>)}
          </div> : <p className="text-sm text-white/80 leading-relaxed">{open ? 'No questions are waiting for a first reply. Try this week’s challenge and ask about a result you’d like someone to check.' : 'Open the forum to find someone looking for a first reply.'}</p>}
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#edd097]">
            <Link className="hover:underline" href="/forum?sort=open">Unanswered questions →</Link>
            {!open?.count && <Link className="hover:underline" href="/challenge">Try the challenge →</Link>}
          </div>
        </section>
        <section className="border rounded-xl bg-card p-5 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-800">Peer recognition</p>
          {credits?.length ? <><h2 className="font-serif text-2xl mt-2">Recent answers and reviews</h2>
            <CreditList items={credits.slice(0,3)} showAuthors/></> : <>
            <h2 className="font-serif text-3xl mt-3 mb-2">Check a finding</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">Run another member’s experiment. Share the steps and what you observed. A match, a different result or a documented obstacle all count toward a Reviewer badge.</p>
          </>}
          <Link href="/teams/reviews" className={link + ' inline-block mt-4'}>Review a result →</Link>
        </section>
      </div>
      <div className="flex flex-wrap justify-between items-baseline gap-3 mb-4">
        <h2 className="font-serif text-3xl">Reputation leaderboard</h2>
        <Link className={link} href="#rules">How points work ↓</Link>
      </div>

      {ranking.error ? <p role="alert">Reputation couldn’t load. Please try again.</p> : rows.length === 0 ? (
        <div className="rounded-lg border border-border bg-muted/30 px-6 py-12 text-center text-sm text-muted-foreground">
          No community points yet. Answer a question or contribute a replication to get started.
        </div>
      ) : (
        <ol className="flex flex-col divide-y divide-border border border-border rounded-lg overflow-hidden bg-card">
          {rows.map((r, i) => {
            const d = display(r)
            const badges = badgesFor(r)
            return (
              <li key={r.contributor} className="flex items-start gap-2 sm:gap-4 px-3 sm:px-4 py-4 hover:bg-secondary/30 transition-colors">
                <span className="w-6 text-right font-mono text-sm text-muted-foreground tabular-nums mt-1.5">{i + 1}</span>
                <Avatar username={d.username ?? d.name} githubUsername={d.gh} size={36} className="mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0 [overflow-wrap:anywhere]">
                  <div className="flex items-center gap-2 flex-wrap">
                    {d.username ? (
                      <Link href={`/profile/${encodeURIComponent(d.username)}`} className="font-medium text-foreground hover:underline underline-offset-4">
                        {d.name}
                      </Link>
                    ) : d.gh ? (
                      <a href={`https://github.com/${d.gh}`} target="_blank" rel="noopener noreferrer"
                        className="font-medium text-foreground hover:underline underline-offset-4">{d.name}</a>
                    ) : (
                      <span className="font-medium text-foreground">{d.name}</span>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {!!r.n_accepted && <span className="mr-2">{r.n_accepted} accepted {r.n_accepted === 1 ? 'answer' : 'answers'}</span>}
                      {!!r.n_endorsed && <span className="mr-2">{r.n_endorsed} community {r.n_endorsed===1?'pick':'picks'}</span>}
                      {!!r.n_reviews && <span className="mr-2">{r.n_reviews} {r.n_reviews===1?'review':'reviews'}</span>}
                      {r.n_replications > 0 && `${r.n_replications} replication${r.n_replications > 1 ? 's' : ''} · `}
                      {r.n_wiki > 0 && `${r.n_wiki} wiki${r.n_wiki > 1 ? 's' : ''} · `}
                      {r.n_submissions > 0 && `${r.n_submissions} submission${r.n_submissions > 1 ? 's' : ''}`}
                    </span>
                  </div>
                  {badges.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {badges.map(bd => (
                        <span key={bd.key} title={bd.desc}
                          className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ring-1 ${TIER_STYLE[bd.tier]}`}>
                          {bd.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="text-right shrink-0 mt-0.5">
                  <div className="font-mono font-bold text-foreground tabular-nums">{r.reputation.toLocaleString()}</div>
                  <div className="text-[10px] text-muted-foreground uppercase tracking-wide">rep</div>
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {house && (
        <p className="mt-4 text-xs text-muted-foreground">
          Plus founding content seeded by the ConvexPi team — {house.n_replications} reference
          replications and {house.n_wiki} paper wikis — which we keep off the community leaderboard.
        </p>
      )}

      {/* How to earn */}
      <div id="rules" className="scroll-mt-24 mt-10 rounded-lg border border-border bg-secondary/40 px-6 py-6">
        <h2 className="font-serif text-xl text-foreground mb-4">How to earn reputation</h2>
        <p className="text-sm text-muted-foreground leading-relaxed mb-4">An answer to someone else’s question earns up to five points. Two net upvotes earn three points. Acceptance replaces that award with five. Points follow the current votes and acceptance, and disappear if the answer is removed.</p>
        <div className="grid sm:grid-cols-2 gap-x-8 gap-y-2 max-w-2xl">
          {POINT_RULES.map(rule => (
            <div key={rule.action} className="flex items-baseline justify-between gap-3 border-b border-border/60 py-1.5">
              <span className="text-sm text-muted-foreground">{rule.action}</span>
              <span className="font-mono text-sm font-semibold text-teal-800 shrink-0">{rule.points}</span>
            </div>
          ))}
        </div>
        <h3 className="font-medium mt-5 mb-2">Research badges</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">At 1, 3 and 10 accepted answers you earn Helper, Guide and Mentor. At 1, 3 and 10 independent checks you earn Reviewer, Regular reviewer and Senior reviewer. Reviews earn points under the same rules as other answers. A net score of at least two also earns Community pick.</p>
        <div className="flex flex-wrap gap-4 mt-5 text-sm">
          <a href="https://github.com/convexpi/replications/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener noreferrer"
            className="font-medium text-teal-800 hover:underline">Contribute a replication ↗</a>
          <Link href="/papers" className="font-medium text-teal-800 hover:underline">Improve a paper wiki →</Link>
          <Link href="/compete" className="font-medium text-teal-800 hover:underline">Enter a competition →</Link>
        </div>
      </div>
    </div>
  )
}
