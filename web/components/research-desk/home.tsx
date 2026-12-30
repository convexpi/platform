import { createClient } from '@/lib/supabase/server'
import { articles } from '@/lib/blog'
import { horizons, publicationStudy } from '@/lib/publication'
import { notes } from '@/lib/replication-notes'
import { prepareVisit, type Visit } from '@/lib/desk-briefing'
import { forecastBoard, type Story, type Score } from '@/lib/research-desk'
import panel from '@/public/research/comparison.json'
import { weeklyChallenge } from '@/lib/community-challenge'
import { WeeklyQuestionCard } from '@/components/forum/weekly-question'
import { deskCommunity } from './community'
import { Desk } from './desk'
import { archivedBookmarks, publicPapers, publicProjects, readPreferences } from './reading-list'

type Paper = {
  id: string; title: string; journal: string | null; year: number | null
  wiki_generated_at: string; topics: string[] | null; authors: (string | { name: string })[] | null
}

const chart = horizons.map(years => {
  const { lower, rows } = publicationStudy({ years, fixed: false })
  return { years, lower, count: rows.length }
})
const decade = publicationStudy({ years: 10, fixed: false })
const factors = (['fama_french_hml', 'jegadeesh_titman_momentum', 'fama_french_smb',
  'cooper_gulen_schill_investment', 'sloan_accruals'] as const).map(id => ({
  name: notes[id].label, href: '/replications/' + id, returns: panel.returns[id].slice(-12),
}))

// Dates here are release dates, distinct from observation and paper publication dates.
const releases: Story[] = [
  {
    kind: 'Study', date: '2026-12-26', title: 'Which strategies lost ground after publication?',
    summary: `Over ten years on each side, ${decade.lower} of ${decade.rows.length} strategies had a lower gross Sharpe afterward. Of those, ${decade.lowerPositive} still earned positive average returns.`,
    by: 'ConvexPi Research', topics: ['Replication', 'Factor investing'], href: '/research/publication',
  },
  {
    kind: 'Notebook', date: '2026-12-25', title: 'Three paper checks you can run offline',
    summary: 'Recalculate false discovery bounds, count reversal lags and test the effect of entry prices in one Python notebook.',
    by: 'ConvexPi Research', topics: ['Replication', 'Reversal', 'Earnings'], href: '/research/three-paper-checks.ipynb',
  },
  {
    kind: 'Study', date: '2026-12-25', title: 'What did the AI rulebook add?',
    summary: 'Follow two paths through Koijen and Levy’s Table 7. Separate the contribution of the rulebook from the earnings surprise.',
    by: 'ConvexPi Research', topics: ['Earnings', 'AI'], href: '/research/earnings-clock',
  },
  {
    kind: 'Study', date: '2026-12-25', title: 'Where did the first day’s rebound go?',
    summary: 'Trace all 420 pairs of trading days to see which responses a monthly reversal test can capture.',
    by: 'ConvexPi Research', topics: ['Reversal', 'Replication'], href: '/research/reversal-timing',
  },
  {
    kind: 'Study', date: '2026-12-24', title: 'Reproducing Chen’s false discovery bounds',
    summary: 'Compare the reported inputs with the original workbook and see which three results change with rounding.',
    by: 'ConvexPi Research', topics: ['Statistical tests', 'Replication'], href: '/research/false-discoveries',
  },
  ...articles.map((a): Story => ({
    title: a.title, summary: a.summary, date: a.date, kind: a.paper ? 'Paper' : 'Article',
    by: a.paper ? 'Paper by ' + a.paper.authors : 'ConvexPi Research', href: '/blog/' + a.slug,
    topics: a.figure ? ({ discoveries: ['Statistical tests'], earnings: ['AI', 'Earnings'], reversals: ['Reversal'],
      timing: ['Momentum'], attempts: ['Statistical tests'], value: ['Value'] })[a.figure] : [],
  })),
]

const labels: Record<string, string> = {
  nlp_text: 'AI', ml_finance: 'AI', low_volatility: 'Low volatility', meta: 'Statistical tests',
}
function topic(tag: string) {
  return Object.hasOwn(labels, tag) ? labels[tag] : tag.replaceAll(/[-_]/g, ' ').replace(/^./, c => c.toUpperCase())
}

export async function ResearchHome({ userId }: { userId: string }) {
  const db = await createClient()
  const now = new Date()
  const weekly = weeklyChallenge(now)
  const [preferences, posts, papers, follows, models, scores, history] = await Promise.all([
    readPreferences(db, userId),
    publicProjects(db).lte('published_at', now.toISOString()).order('published_at', { ascending: false }).order('slug').limit(60),
    publicPapers(db).lte('wiki_generated_at', now.toISOString()).order('wiki_generated_at', { ascending: false }).order('id').limit(30),
    db.from('follows').select('following_id').eq('follower_id', userId),
    db.from('sp500_models').select('id,name').eq('status', 'active'),
    db.from('sp500_scores').select('model_id,last_date,live_days,live_sharpe,sharpe'),
    db.from('research_desk_visits').select('seen_at,latest,baseline').eq('user_id', userId).maybeSingle(),
  ])
  const recent = new Set([
    ...(posts.data ?? []).map(p => '/projects/' + p.slug),
    ...(papers.data ?? []).map(p => '/papers/' + p.id),
  ])
  const archive = await archivedBookmarks(db, preferences?.saved ?? [], recent)
  const projects = [...(posts.data ?? []), ...archive.projects]
  const library = [...(papers.data ?? []), ...archive.papers] as Paper[]
  const ids = [...new Set(projects.map(p => p.author_id))]
  const [{ data: authors }, community] = await Promise.all([
    ids.length ? db.from('profiles').select('id,username,display_name').in('id', ids) : { data: [] },
    deskCommunity(userId, [...releases.map(r => r.href), ...library.slice(0, 70).map(p => '/papers/' + p.id)]),
  ])
  const names = new Map((authors ?? []).map(p => [p.id, p.display_name || p.username]))
  const following = new Set((follows.data ?? []).map(f => f.following_id))
  const eastern = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' })
  const today = eastern.format(now)
  const items: Story[] = [
    ...releases,
    ...projects.map((p): Story => ({
      archived: !recent.has('/projects/' + p.slug),
      kind: 'Project', href: '/projects/' + p.slug, date: eastern.format(new Date(p.published_at)),
      title: p.title, summary: p.summary ?? '', by: names.get(p.author_id) || 'Community project',
      topics: [...new Set<string>((p.tags ?? []).map(topic))], followed: following.has(p.author_id),
    })),
    ...library.map((p): Story => ({
      archived: !recent.has('/papers/' + p.id),
      kind: 'Paper', href: '/papers/' + p.id, date: eastern.format(new Date(p.wiki_generated_at)), title: p.title,
      by: p.authors?.map(a => typeof a === 'string' ? a : a.name).join(', ') || 'Research library',
      summary: ['Wiki added', p.journal, p.year].filter(Boolean).join(' · '), topics: [...new Set((p.topics ?? []).map(topic))],
    })),
  ].filter(item => item.date <= today).sort((a, b) => b.date.localeCompare(a.date))
  const board = forecastBoard(models.data ?? [], (scores.data ?? []) as Score[])
  // A partial feed must never become the comparison point for the next visit.
  const partial = !!(archive.partial || posts.error || papers.error || follows.error || models.error || scores.error)
  const visit = partial || history.error || !preferences ? null
    : prepareVisit(history.data as Visit | null, items, board, now.toISOString())
  const keys = Object.keys(panel.returns)
  const pick = keys[Math.floor(Date.parse(today) / 86400000) % keys.length]
  return <Desk key={userId} userId={userId} preferences={preferences} today={today} items={items} factors={factors}
    weeklyQuestion={<WeeklyQuestionCard now={now} compact />}
    chart={chart} month={panel.months.at(-1)!} board={board}
    daily={{ question: notes[pick].question, label: notes[pick].label, href: '/replications/' + pick }}
    weekly={{ id: weekly.id, label: notes[weekly.id].label }} partial={partial} visit={visit} community={community} />
}
