'use client'

import Link from 'next/link'
import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, ArrowUpRight, Bookmark, BookOpen, LoaderCircle, RefreshCw, Check, Download, FileText, FlaskConical, Search, SlidersHorizontal, Users, X } from 'lucide-react'
import { LIVE_MIN_DAYS } from '@/lib/sp500-scoring'
import type { DeskVisit } from '@/lib/desk-briefing'
import { NoticeLink } from '@/components/inbox-controls'
import { Recognition } from '@/components/forum/recognition'
import { Voting } from '@/components/forum/interactions'
import { discussion } from '@/lib/forum'
import { NetworkFeed } from '@/components/network-feed'
import type { DeskCommunity } from './community'
import { Briefing } from './briefing'
import { setPreference } from './preferences'
import { Sparkline } from '@/components/sparkline'
import { cumulative, deskDate, filterFeed, tabs, type Preferences, type FactorLine, type Standings, type Story, type Tab } from '@/lib/research-desk'

type Props = {
  weeklyQuestion?: React.ReactNode
  userId: string; preferences: Preferences | null; today: string; items: Story[]; factors: FactorLine[]; month: string
  weekly?: { id: string; label: string }; community?: DeskCommunity | null; visit?: DeskVisit | null; board: Standings | null; daily: { question: string; label: string; href: string }
  chart: { years: number; lower: number; count: number }[]; partial: boolean
}

const icons = { Paper: BookOpen, Project: Users, Study: FlaskConical, Article: FileText, Notebook: Download }
const eyebrow = 'text-[11px] font-semibold tracking-[0.13em] uppercase'
const action = 'text-sm font-medium text-teal-800 hover:underline underline-offset-4'
const card = 'bg-card border rounded-lg p-5'

function usePreferences(userId: string, initial: Preferences | null) {
  const [base, setBase] = useState(initial)
  const [prefs, setPrefs] = useState<Preferences>(initial ?? { saved: [], topics: [] })
  const [pending, setPending] = useState<string[]>([])
  const [failed, setFailed] = useState(false)
  // A refreshed server response carries the latest cross-device choices. Keep
  // the current tab, search, and monitor period when adopting that response.
  if (base !== initial) {
    setBase(initial)
    setPrefs(initial ?? { saved: [], topics: [] })
    setFailed(false)
  }
  async function toggle(field: keyof Preferences, value: string) {
    const key = field + ':' + value
    if (!initial || pending.includes(key)) return
    const add = !prefs[field].includes(value)
    setPending(prev => [...prev, key])
    try {
      await setPreference(userId, field, value, add)
      setPrefs(prev => ({ ...prev, [field]: add ? [value, ...prev[field]] : prev[field].filter(x => x !== value) }))
      setFailed(false)
    } catch {
      setFailed(true)
    } finally {
      setPending(prev => prev.filter(k => k !== key))
    }
  }
  return { ...prefs, toggle, failed, pending }
}

function FactorMonitor({ factors, month }: Pick<Props, 'factors' | 'month'>) {
  const [period, setPeriod] = useState(1)
  return <section className={card} aria-label="Factor monitor">
    <div className="flex items-center justify-between gap-2">
      <h2 className="font-serif text-2xl">Factor monitor</h2>
      <div className="flex text-xs gap-1">
        {[1, 3, 12].map(n => <button type="button" key={n} aria-label={n + (n === 1 ? ' month' : ' months')}
          aria-pressed={period === n} onClick={() => setPeriod(n)}
          className="py-1.5 px-2 rounded hover:bg-secondary aria-pressed:bg-brand-navy aria-pressed:text-white">{n}M</button>)}
      </div>
    </div>
    <p className="text-xs mt-1 text-muted-foreground">Gross returns through {new Date(month + '-01').toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })}</p>
    <div className="divide-y mt-3" aria-live="polite">
      {factors.map(factor => {
        const value = cumulative(factor.returns.slice(-period)).at(-1)!
        return <Link key={factor.name} href={factor.href}
          className="grid grid-cols-[1fr_60px_64px] items-center gap-2 py-3 text-sm hover:underline">
          <span>{factor.name}</span>
          <Sparkline points={cumulative(factor.returns)} width={60} height={20} className="[&_polyline]:stroke-slate-500" />
          <span className={'text-right font-mono text-[13px] ' + (value < 0 ? 'text-red-700' : 'text-teal-800')}>
            {value > 0 ? '+' : ''}{(100 * value).toFixed(2)}%
          </span>
        </Link>
      })}
    </div>
    <p className="text-xs text-muted-foreground">Lines show 12 months of cumulative returns.</p>
    <Link className={'inline-block mt-4 ' + action} href="/research/compare">Compare strategies →</Link>
  </section>
}

function Forecasts({ board }: Pick<Props, 'board'>) {
  return <section className={card}>
    <p className={eyebrow + ' text-teal-800'}>Competition</p>
    <h2 className="mt-1 font-serif text-2xl">S&amp;P 500 forecasts</h2>
    {board ? <>
      <p className="text-xs text-muted-foreground mt-1">Scored through {deskDate(board.date)}</p>
      <table className="text-xs mt-4 w-full text-right">
        <thead className="text-muted-foreground"><tr><th className="text-left font-normal">Model</th><th className="font-normal">Days</th><th className="font-normal">Sharpe</th></tr></thead>
        <tbody>{board.models.map((m, i) => <tr key={i} className="border-b">
          <th className="text-left py-2.5 font-medium max-w-36 break-words">{m.name}</th>
          <td className="tabular-nums">{m.days}</td><td className="font-mono">{m.score.toFixed(2)}</td>
        </tr>)}</tbody>
      </table>
      <p className="text-xs text-muted-foreground mt-3">Forward results after costs · {LIVE_MIN_DAYS}+ sessions</p>
    </> : <p className="text-sm text-muted-foreground mt-2">No qualifying forward scores available.</p>}
    <Link className={'inline-block mt-4 ' + action} href="/compete/sp500-nextday#standings">Full standings →</Link>
  </section>
}

function StudyChart({ chart }: Pick<Props, 'chart'>) {
  return <figure className="sm:min-w-48">
    <figcaption className="text-xs text-white/80">Strategies with lower Sharpe</figcaption>
    <div className="grid grid-cols-4 gap-3 mt-4">
      {chart.map(point => <div key={point.years} className="text-center text-xs tabular-nums">
        <div>{point.lower}/{point.count}</div>
        <div className="h-20 bg-white/10 flex items-end mt-1.5">
          <div className="w-full bg-[#dabb75]" style={{ height: point.lower * 100 / point.count + '%' }} />
        </div>
        <p className="mt-2 text-white/80">{point.years}y</p>
      </div>)}
    </div>
    <p className="text-[11px] text-white/70 text-center mt-2">Years before and after publication</p>
  </figure>
}

export function Desk({ userId, preferences, community, weekly, weeklyQuestion, visit, today, items, month, factors, board, daily, chart, partial }: Props) {
  const [tab, setTab] = useState<Tab>('Latest')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(false)
  const [limit, setLimit] = useState(10)
  const { topics, saved, toggle, failed, pending } = usePreferences(userId, preferences)
  const router = useRouter()
  const [refreshing, startRefresh] = useTransition()
  const writing = pending.length > 0
  useEffect(() => {
    if (writing || refreshing) return
    let hiddenAt = Date.now()
    function onVisibility() {
      if (document.hidden) hiddenAt = Date.now()
      else if (Date.now() - hiddenAt >= 60000) startRefresh(() => router.refresh())
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [router, writing, refreshing])
  const availableTopics = [...new Set([...items.flatMap(item => item.topics), ...topics])].sort()
  const visible = filterFeed(items, tab, query, saved, topics)
  const known = new Set(items.map(item => item.href))
  const unavailable = saved.filter(href => !known.has(href))
  const savedCount = saved.length
  function select(next: Tab) {
    setTab(next)
    setLimit(10)
  }
  return <div className="mx-auto max-w-7xl px-4 sm:px-7 py-7 md:py-9">
    <header className="flex flex-wrap justify-between gap-5 items-center mb-6">
      <div>
        <p className={eyebrow + ' text-teal-800'}>{new Date(today).toLocaleDateString('en-GB',
          { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
        <div className="flex items-center gap-1 sm:gap-3">
          <h1 className="text-[42px] sm:text-[56px] font-serif mt-1 leading-tight">Research desk</h1>
          <button type="button" aria-label="Refresh research desk" title="Refresh research desk"
            disabled={refreshing || writing} onClick={() => startRefresh(() => router.refresh())}
            className="p-2 rounded text-teal-800 hover:bg-secondary disabled:opacity-50">
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          </button>
          <a href="#monitors" className="lg:hidden text-xs text-teal-800 underline underline-offset-4">Data ↓</a>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 w-full md:w-auto">
        <label className="flex items-center px-3 gap-2 rounded-md border bg-white flex-1 min-w-0 md:w-72">
          <Search size={16} className="text-muted-foreground" />
          <input aria-label="Search research feed" type="search" placeholder="Search the feed" value={query}
            onChange={e => { setQuery(e.target.value); setLimit(10) }} className="min-w-0 w-full text-sm py-2.5" />
        </label>
        <button type="button" aria-expanded={editing} onClick={() => setEditing(!editing)}
          className="rounded-md text-sm bg-brand-navy text-white px-4 py-2.5 flex items-center gap-2">
          {editing ? <X size={16} /> : <SlidersHorizontal size={16} />} My topics{topics.length > 0 && ' (' + topics.length + ')'}
        </button>
      </div>
    </header>
    {visit && <Briefing key={visit.seen_at} userId={userId} visit={visit} items={items} topics={topics} board={board} />}
    {tab === 'Latest' && !query && !editing && weeklyQuestion}
    {editing && <section className={card + ' mb-6'}>
      <h2 className="font-semibold">Follow topics</h2>
      <p className="text-sm mt-1 text-muted-foreground">Following combines your topics with projects from researchers you follow.
        Save topics and bookmarks across devices.</p>
      <div className="my-4 flex flex-wrap gap-2">
        {availableTopics.map(t => <button key={t} type="button" aria-pressed={topics.includes(t)}
          disabled={!preferences || refreshing || pending.includes('topics:' + t)} onClick={() => toggle('topics', t)}
          className="py-2 px-3 border rounded-full text-sm flex gap-1 items-center aria-pressed:bg-teal-800 aria-pressed:text-white">
          {pending.includes('topics:' + t) ? <LoaderCircle className="animate-spin" size={14} /> :
            topics.includes(t) && <Check size={14} />}{t}</button>)}
      </div>
      <button type="button" className={action} disabled={pending.some(k => k.startsWith('topics:'))} onClick={() => { setEditing(false); setQuery(''); select('Following') }}>View following →</button>
      <Link href="/community" className={action + ' ml-4'}>Find researchers →</Link>
    </section>}
    {partial && <p role="status" className="mb-4 text-sm">Some research, follows or standings could not load. Refresh to try again.</p>}
    {!preferences && <p role="alert" className="mb-4 text-sm">Your bookmarks and topics couldn’t load. <button type="button" className={action} onClick={() => window.location.reload()}>Reload the desk</button></p>}
    {failed && <p role="alert" className="sticky top-16 z-10 bg-card p-3 border rounded mb-4 text-sm">
      Couldn’t confirm the change. Try again or <button type="button" className={action} onClick={() => window.location.reload()}>reload the desk</button>.
    </p>}
    <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-7 items-start">
      <section className="min-w-0" aria-label="Research feed" aria-busy={refreshing}>
        <div className="grid grid-cols-3 sm:flex sm:gap-x-6 gap-x-1 border-b mb-4">
          {tabs.map(t => <button key={t} type="button" aria-pressed={t === tab} onClick={() => select(t)}
            className="text-sm font-medium inline-flex gap-1.5 items-center justify-center sm:justify-start pb-3 pt-2 border-b-2 border-transparent text-muted-foreground hover:text-foreground aria-pressed:text-foreground aria-pressed:border-[#b3842f]">
            {t === 'Saved' && <Bookmark size={14} />}{t}{t === 'Saved' && savedCount > 0 && ' (' + savedCount + ')'}
          </button>)}
        </div>
        {tab === 'Saved' && preferences && <p className="text-xs text-muted-foreground mb-4">Most recently saved first · Saved to your account</p>}
        {tab === 'Following' && <p className="text-sm mb-4">{topics.length ? topics.join(' · ') + ' · ' : ''}
          <Link href="/community?view=following" className={action}>Researchers you follow →</Link></p>}
        {tab === 'Following' && community && !query && <section aria-label="My network" className={card + ' mb-5'}>
          <div className="flex justify-between items-center flex-wrap gap-2"><h2 className="font-serif text-2xl">My network</h2>
            <Link href="/community/activity" className={action}>Full activity feed →</Link></div>
          <NetworkFeed rows={community.network}/>
          <div className="flex flex-wrap gap-4"><Link href="/community" className={action}>Find researchers →</Link>
            <Link href="/teams" className={action}>Join a team →</Link></div>
        </section>}
        {tab === 'Saved' && unavailable.length > 0 && !query && <details className="mb-4 text-sm">
          <summary className="cursor-pointer">Unavailable bookmarks ({unavailable.length})</summary>
          <p className="my-2 text-muted-foreground">These links couldn’t be loaded or are no longer public.</p>
          {unavailable.map(href => <div key={href} className="flex gap-3 justify-between items-center py-2">
            <span className="break-all">{href}</span>
            <button type="button" className={action} aria-label={'Remove bookmark for ' + href}
              disabled={refreshing || pending.includes('saved:' + href)} onClick={() => toggle('saved', href)}>Remove</button>
          </div>)}
        </details>}
        {visible.length === 0 && !(tab === 'Following' && community?.network?.length && !query) && !(tab === 'Saved' && !query && (unavailable.length || !preferences)) && <div className={card}>
          <h2 className="font-serif text-2xl">{query ? 'No matches in this view' : tab === 'Saved' ? 'Your reading list is empty' : 'No matching updates yet'}</h2>
          {query ? <button className={action} onClick={() => setQuery('')}>Clear search</button> :
            tab === 'Following' ? <button className={action} onClick={() => setEditing(true)}>Choose topics to follow</button> :
              <button className={action} onClick={() => select('Latest')}>Browse the latest research →</button>}
        </div>}
        {visible.slice(0, limit).map((item, i) => {
          const feature = i === 0 && item.href === '/research/publication'
          const Icon = icons[item.kind]
          const marked = saved.includes(item.href)
          const vote = community?.scores[item.href]
          const busy = pending.includes('saved:' + item.href)
          return <article key={item.href} className={feature ? 'relative p-6 sm:p-7 rounded-lg bg-brand-navy text-white mb-1' : 'relative border-b py-5 break-words'}>
            <button type="button" aria-label={(marked ? 'Remove bookmark for ' : 'Bookmark ') + item.title}
              disabled={!preferences || refreshing || busy} aria-busy={busy} onClick={() => toggle('saved', item.href)} aria-pressed={marked}
              className={'absolute p-2 cursor-pointer hover:text-[#b3842f] ' + (feature ? 'right-3 top-3' : 'right-0 top-4 text-muted-foreground')}>
              {busy ? <LoaderCircle className="animate-spin" size={18} /> : <Bookmark size={18} fill={marked ? '#d2a453' : 'none'} />}
            </button>
            <div className={feature ? 'grid sm:grid-cols-[1fr_200px] items-end gap-7' : 'pr-10'}>
              <div>
                <p className={'text-xs flex items-center gap-2 flex-wrap ' + (feature ? 'text-white/80 pr-6' : 'text-muted-foreground')}>
                  <span className={'flex items-center gap-1.5 ' + eyebrow + (feature ? ' text-[#edd097]' : ' text-teal-800')}><Icon size={14} />{item.kind}</span>
                  <span>·</span><time dateTime={item.date}>{deskDate(item.date)}</time>
                  {item.followed && <span className="text-teal-800">Following</span>}
                </p>
                <h2 className={feature ? 'font-serif text-4xl sm:text-[40px] leading-[1.05] mt-4 text-balance' : 'font-semibold text-lg mt-1.5 leading-snug'}>
                  <a className="hover:underline underline-offset-4" href={item.href} download={item.kind === 'Notebook'}>
                    {item.title}{item.kind === 'Notebook' && <Download size={15} className="inline ml-2" />}
                  </a>
                </h2>
                <p className={'text-sm leading-relaxed mt-2 ' + (feature ? 'text-white/85' : 'text-muted-foreground line-clamp-2')}>{item.summary}</p>
                {feature ? <Link className="mt-5 inline-flex gap-2 items-center text-sm font-semibold text-[#edd097]" href={item.href}>Explore the data <ArrowRight size={15} /></Link> :
                  <p className="text-xs flex flex-wrap items-center gap-2 mt-2.5 text-muted-foreground">
                    <span className="line-clamp-1 max-w-full">{item.by}</span>
                    {item.topics.slice(0, 2).map(t => <button key={t} type="button" onClick={() => { setQuery(t); select('Latest') }}
                      className="max-w-full break-words rounded bg-secondary px-2 py-1 hover:underline">{t}</button>)}
                  </p>}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-xs">
                  {vote && <Voting key={item.href + ':' + vote.mine + ':' + vote.score} target={item.href} initial={vote} login={null} label={item.title} />}
                  <Link href={item.kind === 'Project' ? item.href : discussion(item.href)}
                    className={'font-medium hover:underline ' + (feature ? 'text-white' : 'text-teal-800')}>
                    {item.kind === 'Project' ? 'Vote and comment on project →' : 'Discuss →'}
                  </Link>
                </div>
              </div>
              {feature && <StudyChart chart={chart} />}
            </div>
          </article>
        })}
        {limit < visible.length && <button className={action + ' py-5'} onClick={() => setLimit(limit + 10)}>Show more research ↓</button>}
      </section>
      <aside id="monitors" className="grid gap-5 scroll-mt-20" aria-label="Research monitors">
        {!!community?.alerts.length && <section aria-label="Forum updates" className={card}>
          <div className="flex gap-2 items-center justify-between">
            <h2 className="font-serif text-2xl">Forum updates</h2>
            <Link className={action} href="/notifications">Inbox →</Link>
          </div>
          <div className="divide-y mt-2">
            {community.alerts.map(alert => <NoticeLink key={alert.id} notice={alert}
              className="block text-sm py-3 hover:underline break-words" />)}
          </div>
        </section>}
        {weekly && <section aria-label="Research participation" className={card}>
          <p className={eyebrow + ' text-teal-800'}>Weekly challenge · {weekly.label}</p>
          <h2 className="font-serif text-2xl mt-2">Which year matters more?</h2>
          <Link href={'/challenge?study=' + weekly.id} className={action + ' block mt-2'}>Try it in your browser →</Link>
          {community?.steps?.map(step => <Link key={step.href} href={step.href} className="block mt-4 border-t pt-3 hover:underline">
            <span className="block text-sm font-medium">{step.title} →</span>
            <span className="text-xs text-muted-foreground">{step.detail}</span>
          </Link>)}
          {community?.steps === null && <p role="status" className="text-xs mt-2">Team updates couldn’t load.</p>}
          <Link href={'/teams?study=' + weekly.id} className={action + ' mt-3 inline-block'}>Weekly replication team →</Link>
        </section>}
        <section aria-label="Community questions" className={card}>
          <p className={eyebrow + ' text-teal-800'}>Open-source finance</p>
          {community?.standing && <div className="flex items-center gap-3 mt-3 text-xs flex-wrap">
            <span>Your reputation</span><Recognition row={community.standing}/>
          </div>}
          <h2 className="font-serif text-2xl mt-2">{community?.open?.count ? 'Waiting for a first answer' : 'Community questions'}</h2>
          {community?.open?.items.length ? <div className="divide-y">
            {community.open.items.map(row => <Link key={row.id} href={'/forum?thread=' + row.id} className="block py-3 text-sm hover:underline [overflow-wrap:anywhere]">
              {row.title}<span className="block mt-1 text-xs text-teal-800">Asked {deskDate(row.created_at)} · Answer →</span>
            </Link>)}
          </div> : community?.latest.length ? <div className="divide-y">
            {community.latest.map(row => <Link key={row.id} href={'/forum?thread=' + row.id} className="block py-3 text-sm hover:underline break-words">
              {row.title}<span className="block mt-1 text-xs text-muted-foreground">{row.answers} {row.answers === 1 ? 'answer' : 'answers'}</span>
            </Link>)}
          </div> : <p className="my-3 text-sm text-muted-foreground">Ask about a result, share a notebook or help someone get started.</p>}
          <div className="flex gap-x-4 gap-y-3 flex-wrap mt-2">
            <Link href="/forum?sort=open" className={action}>Unanswered questions →</Link>
            <Link href="/contributors" className={action}>Contributors →</Link>
            <Link href="/teams/reviews" className={action}>Review a result →</Link>
            <Link href="/community/activity" className={action}>My activity feed →</Link>
            <Link href="/forum" className={action}>Forum →</Link>
            <Link href="/forum?view=following" className={action}>Following →</Link>
            <Link href="/forum?room=research" className={action}>Chat →</Link>
            <a href="https://github.com/convexpi" className={action}>GitHub ↗</a>
          </div>
        </section>
        <FactorMonitor month={month} factors={factors} />
        <section className="px-5 py-4 border-l-2 border-brand-gold bg-secondary/60">
          <p className={eyebrow}>Today’s question · {daily.label}</p>
          <h2 className="font-serif text-2xl leading-tight my-2">{daily.question}</h2>
          <Link className={action + ' inline-flex items-center gap-1'} href={daily.href}>Open replication <ArrowUpRight size={14} /></Link>
        </section>
        <Forecasts board={board} />
      </aside>
    </div>
  </div>
}
