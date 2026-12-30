import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowUpRight, Check, Code2, Hash, MessageCircle, Search } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { isAdmin, tryCreateAdminClient } from '@/lib/supabase/admin'
import { areaKeys, areas, discussion, forumReturn, isId, type Entry } from '@/lib/forum'
import { WeeklyEvidence } from '@/components/forum/weekly-question'
import { WeeklyOpening } from '@/components/forum/weekly-opening'
import { questionForThread, questionForWeek, weekHref, type WeeklyQuestion } from '@/lib/weekly-question'
import { deskDate } from '@/lib/research-desk'
import { Composer, Controls, FollowQuestion, Voting } from '@/components/forum/interactions'
import { Byline, Message } from '@/components/forum/message'
import { CommunityChallenge } from '@/components/forum/challenge'
import { Room } from '@/components/forum/room'
import { outcomes } from '@/lib/replication-review'
import { ReviewSummary } from '@/components/forum/review-counts'
import { BaselineCheck } from '@/components/forum/baseline'
import { ResumeQuestion } from '@/components/forum/ask-research'
import { Recognition } from '@/components/forum/recognition'
import { reputations } from '@/lib/recognition'
import { weeklyChallenge } from '@/lib/community-challenge'
import { loadForum } from './data'

export const metadata = {
  title: 'Research forum — ConvexPi',
  description: 'Compare replications, ask finance questions and build open-source research tools together.',
}
const link = 'text-teal-800 font-medium hover:underline underline-offset-4'
const eyebrow = 'text-[11px] font-semibold tracking-[0.13em] uppercase'
const nav = 'pb-3 border-b-2 border-transparent aria-[current=page]:border-[#b3842f] aria-[current=page]:text-foreground text-muted-foreground hover:text-foreground'
const card = 'border bg-card rounded-lg p-5'

function WeekLinks({ item, current }: { item: WeeklyQuestion; current: string }) {
  return <nav aria-label="Weekly discussions" className="flex gap-4 flex-wrap justify-between text-sm">
    {item.previous && <Link className={link} href={item.previous}>← Previous question</Link>}
    {item.weekOf !== current && <Link className={link} href={weekHref(current)}>This week’s question →</Link>}
    <Link className={link} href={discussion(item.path)}>All study questions →</Link>
  </nav>
}

export default async function ForumPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams
  const now = new Date()
  const weekly = weeklyChallenge(now)
  const requested = questionForWeek(raw.week, now)
  if (raw.week !== undefined && !requested) notFound()
  const params: Record<string, string> = {}
  for (const key of ['room', 'thread', 'answer', 'area', 'sort', 'q', 'view', 'research', 'page']) {
    const value = raw[key]
    if (typeof value === 'string' && value.length <= 512) params[key] = value
  }
  if (requested) {
    delete params.room
    params.thread = requested.thread
  }
  const db = tryCreateAdminClient()
  const { data: { user } } = await (await createClient()).auth.getUser()
  const viewer = user?.id ?? null
  const admin = !!viewer && isAdmin(viewer)
  const result = db ? await loadForum(db, params, viewer, admin).catch(() => undefined) : undefined
  if (result === null && requested) return <main className="max-w-3xl mx-auto px-4 py-9 sm:py-12">
    <Link className={link + ' text-sm'} href="/forum">← Research forum</Link>
    <section className="my-5 rounded-xl overflow-hidden border bg-card">
      <header className="bg-brand-navy text-white p-5 sm:p-8">
        <p className={eyebrow + ' text-[#edd097]'}>Question of the week · {deskDate(requested.weekOf)}</p>
        <h1 className="font-serif text-4xl sm:text-5xl mt-3 text-balance">{requested.question}</h1>
      </header>
      <div className="p-5 sm:p-8">
        <WeeklyEvidence item={requested}/>
        <div className="mt-6 pt-5 border-t">
          {viewer ? <WeeklyOpening key={requested.weekOf} week={requested.weekOf}/> : <>
            <p className="mb-3 text-sm">No posts yet. Start the discussion with your own observation or question.</p>
            <Link className={link} href={forumReturn(requested.href)}>Sign in to start the discussion →</Link>
          </>}
        </div>
      </div>
    </section>
    <WeekLinks item={requested} current={weekly.weekOf}/>
  </main>
  if (result === null) notFound()
  if (!result) return <section className="mx-auto max-w-4xl px-5 py-16">
    <h1 className="font-serif text-5xl">Research forum</h1>
    <p className="my-5">Discussions couldn’t load. Try again shortly.</p>
    <Link className={link} href="/research">Explore the research library →</Link>
  </section>
  const { area, view, q, room, page, thread, subject, following, sort, labels, entries, more, mine } = result
  const questions = view === 'questions'
  const open = questions && sort === 'open'
  const featured = thread && questionForThread(thread.id, now)
  const standings = db && view !== 'reports' ? await reputations(db, [
    ...entries.map(row => row.author_id), ...(thread ? [thread.author_id] : []),
  ]) : null
  const ranking = view === 'research'
  const review = view === 'reports'
  const back = thread ? '/forum?thread=' + thread.id : subject ? discussion(subject.path)
    : ranking ? '/forum?view=research' : area ? '/forum?area=' + area : '/forum'

  function href(change: Record<string, string>) {
    const next = new URLSearchParams({ ...params, page: '', ...change })
    for (const key of [...next.keys()]) if (!next.get(key)) next.delete(key)
    return '/forum' + (next.size ? '?' + next : '')
  }
  function vote(target: string, score: number, label: string, own = false, answer = false) {
    return <Voting key={target + ':' + score + ':' + mine.get(target)} target={target}
      initial={{ score, mine: mine.get(target) ?? 0 }} label={label} own={own} answer={answer} login={viewer ? null : back} />
  }
  function entryCard(entry: Entry) {
    const own = entry.author_id === viewer
    const accepted = thread?.accepted_id === entry.id
    const isQuestion = entry.kind === 'question'
    const prompt = isQuestion && questionForThread(entry.id, now)
    const detail = !!thread || review
    const destination = entry.kind === 'chat' ? '/forum?room=' + entry.area : '/forum?thread=' + (entry.parent_id ?? entry.id)
    return <article key={entry.id} id={'entry-' + entry.id} className={'py-5 min-w-0 scroll-mt-20 target:ring-2 target:ring-teal-700/40 [overflow-wrap:anywhere] ' +
      (accepted ? 'px-4 rounded-lg border border-teal-700/30 bg-teal-50/50' : 'border-b')}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs mb-2">
        <Link className={'rounded bg-secondary px-2 py-1 ' + link} href={'/forum?area=' + entry.area}>{areas[entry.area].label}</Link>
        {prompt && !thread && <Link className={link} href={prompt.href}>Question of the week · {deskDate(prompt.weekOf)}</Link>}
        {accepted && <span className="flex gap-1 items-center font-semibold text-teal-800"><Check size={14} /> Accepted answer</span>}
        {entry.review_outcome && <span className="font-semibold rounded bg-secondary px-2 py-1">Review · {outcomes[entry.review_outcome]}</span>}
        {entry.accepted_id && !entry.replication_task && <span className="font-medium text-teal-800">✓ Solved</span>}
        {review && <Link className={link} href={destination}>View context ↗</Link>}
        <Byline entry={entry} />
        <Recognition row={standings?.get(entry.author_id)}/>
      </div>
      {entry.title && <h2 className={detail ? 'font-serif text-3xl sm:text-4xl mb-3' : 'font-semibold text-lg leading-snug mb-1.5'}>
        <Link className="hover:underline underline-offset-4" href={destination}>{entry.title}</Link></h2>}
      {detail ? <Message body={entry.body} /> : <p className="text-sm text-muted-foreground line-clamp-2">{entry.body}</p>}
      {entry.subject && !subject && <Link className={'inline-block mt-2 text-xs ' + link}
        href={discussion(entry.subject)}>Discussing · {labels.get(entry.subject) ?? 'Library paper'}</Link>}
      <div className="flex gap-x-4 gap-y-2 items-center flex-wrap mt-3">
        {entry.kind !== 'chat' && vote(entry.id, entry.score, isQuestion ? entry.title! : 'answer by ' + entry.username, own, entry.kind === 'answer')}
        {isQuestion && <Link href={destination} className={'text-sm flex gap-1.5 items-center ' + link}>
          <MessageCircle size={15} />{!entry.answers && !own && !detail ? (entry.replication_task ? 'Review this result' : 'Be first to answer') :
            entry.answers + (entry.answers === 1 ? ' answer' : ' answers')}</Link>}
        {(thread || view === 'following') && isQuestion && viewer && <FollowQuestion key={entry.id + String(following)} id={entry.id} initial={view === 'following' || following} />}
        {detail && viewer && <Controls id={entry.id} owner={own} moderator={admin} review={review} question={isQuestion}
          canAccept={entry.kind === 'answer' && thread?.author_id === viewer} accepted={accepted} />}
      </div>
    </article>
  }

  return <div className="mx-auto max-w-6xl px-4 sm:px-7 py-8 md:py-11">
    <header className="mb-7">
      <p className={eyebrow + ' text-teal-800'}>Community · Open-source finance</p>
      <h1 className="font-serif text-5xl sm:text-6xl my-2">{room ? 'Chat rooms' : ranking ? 'Community picks' : review ? 'Reported posts' : open ? 'Unanswered questions' : 'Research forum'}</h1>
      <p className="text-muted-foreground leading-relaxed max-w-2xl">
        {room ? 'Talk through a result with other readers. Start a forum question when the answer deserves a permanent home.' :
          open ? 'Start with the oldest question. Share a source, show a calculation or explain one step that helped you.' :
          ranking ? 'Vote for work that helps you understand, reproduce or challenge a result. Scores reflect community votes, not expected returns.' :
          'Ask your first question, compare results with other researchers, or share a fix that others can run.'}
      </p>
    </header>
    <nav aria-label="Community spaces" className="flex flex-wrap gap-x-4 sm:gap-x-5 gap-y-1 text-sm font-medium mb-6 border-b">
      <Link className={nav} aria-current={questions || thread ? 'page' : undefined} href="/forum">Questions</Link>
      <Link className={nav} aria-current={ranking ? 'page' : undefined} href="/forum?view=research">Top research</Link>
      <Link className={nav} aria-current={room ? 'page' : undefined} href="/forum?room=start">Chat rooms</Link>
      <Link className={nav + ' hidden sm:block'} href="/community">Researchers</Link>
      {viewer && <Link className={nav} aria-current={view === 'following' ? 'page' : undefined} href="/forum?view=following">Following</Link>}
      {admin && <Link className={nav} aria-current={review ? 'page' : undefined} href="/forum?view=reports">Reports</Link>}
    </nav>
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_295px] items-start">
      <div className="min-w-0">
        {room && <>
          <nav className="flex flex-wrap gap-2 lg:hidden mb-4" aria-label="Switch rooms">
            {areaKeys.map(k => <Link key={k} href={'/forum?room=' + k} className={'text-xs border px-2.5 py-2 rounded-lg ' + (k === room ? 'bg-brand-navy text-white' : 'bg-card')}># {areas[k].label}</Link>)}
          </nav>
          <Room key={room} area={room} viewer={viewer} admin={admin} />
        </>}
        {thread && <Link className={link + ' text-sm inline-block mb-4'} href={subject ? discussion(subject.path) : '/forum'}>← All questions</Link>}
        {questions && subject && isId(raw.draft) && <ResumeQuestion key={raw.draft} path={subject.path} token={raw.draft}/>}
        {subject && <section className="rounded-lg p-5 bg-brand-navy text-white mb-5">
          <span className={eyebrow + ' text-[#edd097]'}>{featured ? 'Question of the week · ' + deskDate(featured.weekOf) : subject.kind + ' · Research discussion'}</span>
          <h2 className="font-serif text-3xl my-3">{featured ? featured.label : subject.title}</h2>
          <div className="flex items-center flex-wrap gap-4">
            {subject.kind === 'Replication' && <Link className="text-sm text-[#edd097]" href={'/teams?study=' + subject.path.split('/').pop()}>Team workspace →</Link>}
            {subject.kind !== 'Collection' && vote(subject.path, result.subjectScore, 'this research')}
            <a className="text-sm hover:underline" href={subject.path}>{subject.kind === 'Notebook' ? 'Download notebook' : 'Open research'} ↗</a>
          </div>
        </section>}
        {featured && <>
          <WeekLinks item={featured} current={weekly.weekOf}/>
          <details className="mt-4 border rounded-lg p-4 bg-card">
            <summary className="cursor-pointer font-medium text-sm">Check the research behind this question</summary>
            <div className="mt-3"><WeeklyEvidence item={featured}/></div>
          </details>
        </>}
        {(questions || ranking) && <>
          <div className="flex flex-wrap gap-3 items-start mb-4">
            <form action="/forum" className="flex gap-2 bg-card border rounded-md px-3 items-center flex-1 min-w-44">
              {Object.entries(params).filter(([key]) => ['area','view','research','sort'].includes(key)).map(([key, value]) =>
                <input type="hidden" key={key} name={key} value={value} />)}
              <input className="text-sm py-2.5 min-w-0 flex-1" key={q} defaultValue={q} name="q" maxLength={100} type="search"
                aria-label="Search" placeholder={ranking ? 'Search research' : 'Search questions'} />
              <button aria-label="Search forum" type="submit"><Search size={17}/></button>
            </form>
            {questions && <Composer key={back} back={back} signedIn={!!viewer} area={area ?? (subject ? 'research' : 'start')} subject={subject?.path} />}
          </div>
          {q && <Link href={href({ q: '' })} className={link + ' text-sm break-all'}>Clear search for “{q}” ×</Link>}
        </>}
        {questions && <div className="flex flex-wrap gap-2 items-center border-b pb-4">
          {['latest', 'top', 'open'].map((name, i) => <Link key={name} href={href({sort: name})}
            aria-current={sort === name ? 'page' : undefined} className="rounded-md text-sm px-3 py-1.5 hover:bg-secondary aria-[current=page]:bg-brand-navy aria-[current=page]:text-white">
            {['Latest', 'Top voted', 'Unanswered'][i]}</Link>)}
          {area && <Link className={link + ' text-xs'} href={href({area: ''})}>{areas[area].label} ×</Link>}
        </div>}
        {open && <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm py-4 text-muted-foreground">
          <span>{result.openCount ?? entries.length} waiting for a first reply · Oldest first</span>
          <Link href="/teams/reviews" className={link}>Replication reviews →</Link>
        </div>}
        {thread && <>
          {entryCard(thread)}
          {thread.replication_task && <section aria-label="Community reviews" className="my-5 p-4 sm:p-5 rounded-xl bg-card border space-y-3">
            <div className="flex justify-between gap-3 flex-wrap items-center">
              <h2 className="font-serif text-2xl">Community reviews</h2>
              <Link className={link + ' text-sm'} href="/teams/reviews">Review queue →</Link>
            </div>
            {result.counts ? <ReviewSummary counts={result.counts}/> : <p role="status">Review counts unavailable.</p>}
            <p className="text-sm text-muted-foreground leading-relaxed">Each reviewer can record one outcome. Votes and accepted answers do not change the counts.</p>
            {result.ownReview ? <Link className={'block text-sm ' + link} href={back + '&answer=' + result.ownReview + '#entry-' + result.ownReview}>Your review →</Link> :
              <p className="text-sm">{viewer === thread.author_id ? 'Other members can review your result.' :
                result.canReview ? 'Tried it yourself? Select a review outcome below and share the evidence.' :
                !viewer ? <Link className={link} href={'/login?next=' + encodeURIComponent(back)}>Sign in to review →</Link> : null}</p>}
            {thread.subject && <BaselineCheck study={thread.subject.slice('/replications/'.length)}/>}
          </section>}
          {!thread.replication_task && thread.author_id === viewer && thread.answers > 0 && !thread.accepted_id &&
            <p className="mt-4 text-sm text-teal-800">Did someone solve it? Accept their answer to pin it and give them credit.</p>}
          <div className="my-5"><Composer key={thread.id} canReview={result.canReview} parent={thread.id} area={thread.area} signedIn={!!viewer} back={back} /></div>
          {thread.answers > 0 && <h2 className="text-xl font-serif mb-4">Answers · Accepted first, then by score</h2>}
        </>}
        {view === 'following' && <div className="flex flex-wrap items-center gap-3 justify-between mb-4">
          <h2 className="font-serif text-2xl">Questions you follow</h2>
          <Link href="/notifications" className={link + ' text-sm'}>Open inbox →</Link>
          {!entries.length && <p className="text-sm text-muted-foreground">Open a question and choose “Follow question” to get replies here and in your inbox.</p>}
        </div>}
        {entries.map(entryCard)}
        {ranking && result.research.map(r => <article className="flex flex-wrap gap-3 items-center border-b py-5" key={r.path}>
          {vote(r.path, r.score, r.title)}
          <div className="flex-1 min-w-48">
            <p className="text-xs text-muted-foreground mb-1">{r.kind} · {r.votes} {r.votes === 1 ? 'vote' : 'votes'}</p>
            <a href={r.path} className="font-semibold hover:underline">{r.title}</a>
          </div>
          <Link className={link + ' text-sm'} href={discussion(r.path)}>Discuss →</Link>
        </article>)}
        {view !== 'following' && !room && !thread && !entries.length && !result.research.length && <div className="my-6 bg-secondary/60 border-l-2 border-brand-gold p-5">
          <p className="font-serif text-2xl">{review ? 'No open reports' : q || ranking || page > 1 ? 'No matches' : open ? 'No questions waiting here' : 'No questions yet'}</p>
          {questions && !q && !subject && !area && page===1 && <>
            <p className="text-sm mt-2 text-muted-foreground">Question of the week</p>
            <p className="my-3 font-medium">{weekly.question}</p>
            <Link className={link + ' text-sm'} href={weekHref(weekly.weekOf)}>View weekly discussion →</Link>
          </>}
          {open && (q || subject || area) && <Link href="/forum?sort=open" className={link + ' text-sm'}>See all unanswered questions →</Link>}
          {questions && !q && (subject || area) && !open && <p className="text-sm mt-2">{subject ? 'Which assumption would you change first? Share what you tried and what happened.' : areas[area ?? 'start'].prompt}</p>}
        </div>}
        {(more || page > 1) && <nav className="flex gap-5 mt-5 text-sm" aria-label="Pages">
          {page > 1 && <Link className={link} href={href({page: String(page - 1)})}>← Previous</Link>}
          {more && <Link className={link} href={href({page: String(page + 1)})}>Next →</Link>}
        </nav>}
      </div>
      <aside className="space-y-5">
        <section className={card}>
          <h2 className="font-serif text-2xl mb-4">{room ? 'Chat rooms' : 'Browse by topic'}</h2>
          <div className="grid gap-3">
            {areaKeys.map(k => <div key={k} className="flex justify-between gap-2 items-center text-sm">
              <Link className={'hover:underline ' + ((room ?? area) === k ? 'text-teal-800 font-semibold' : '')}
                href={room ? '/forum?room=' + k : '/forum?area=' + k + (open ? '&sort=open' : '')}>{room && '# '}{areas[k].label}</Link>
              <Link className={link + ' text-xs flex items-center'} href={'/forum?' + (room ? 'area=' : 'room=') + k}
                aria-label={areas[k].label + (room ? ' questions' : ' chat')}>{!room && <Hash size={12}/>}{room ? 'Q&A' : 'Chat'}</Link>
            </div>)}
          </div>
        </section>
        {!room && !review && <section className={card}>
          <p className={eyebrow + ' text-teal-800'}>Research reputation</p>
          <h2 className="font-serif text-2xl my-2">Help someone get unstuck</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">Earn 3 points when your answer to another member reaches a net score of 2, or 5 if they accept it.</p>
          <div className="grid gap-2 text-sm mt-3">
            {!open && <Link className={link} href="/forum?sort=open">Unanswered questions →</Link>}
            <Link className={link} href="/contributors">Meet the contributors →</Link>
          </div>
        </section>}
        {questions && <CommunityChallenge selected={subject?.path} item={weekly} />}
        <section className="rounded-lg bg-brand-navy text-white p-5">
          <Code2 size={23} className="text-[#edd097]" />
          <h2 className="font-serif text-2xl mt-2">Build in the open</h2>
          <p className="text-sm mt-2 text-white/80 leading-relaxed">Run a replication, publish your notebook, or help someone reproduce a result.</p>
          <div className="grid text-sm mt-4 gap-3 text-[#edd097]">
            <Link href="/teams/reviews">Review a replication →</Link>
            <Link href="/community">Meet the researchers →</Link>
            <Link href="/replications">Find a replication →</Link>
            <Link href="/projects/new">Share a GitHub project →</Link>
            <a className="flex gap-1 items-center" href="https://github.com/convexpi/replications">Browse the source <ArrowUpRight size={14}/></a>
          </div>
        </section>
        <section className="border-l-2 border-brand-gold pl-4 text-sm leading-relaxed">
          <h2 className="font-semibold">Good research welcomes questions.</h2>
          <p className="mt-1 text-muted-foreground">Show your evidence, credit the source and be kind to newcomers. Keep private data, promotions and trade solicitations out of public posts.</p>
        </section>
      </aside>
    </div>
  </div>
}
