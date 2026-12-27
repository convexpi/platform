import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { tryCreateAdminClient } from '@/lib/supabase/admin'
import { FollowButton } from '@/components/follow-button'
import { Avatar } from '@/components/avatar'
import { teamLink } from '@/lib/replication-teams'
import { paperFor } from '@/lib/replication-citations'
import { reputations } from '@/lib/recognition'
import { Recognition } from '@/components/forum/recognition'
import { CommunitySearch } from './search'

export const metadata = { title: 'Researchers — ConvexPi', description: 'Find collaborators by study, published work and forum answers.' }
const link = 'text-sm font-medium text-teal-800 hover:underline'
const views = { active: 'All researchers', helpers: 'Answering questions', authors: 'Publishing results', teams: 'On a team', following: 'Following' }
export default async function CommunityPage({ searchParams }: { searchParams: Promise<{ q?: string; view?: string; page?: string }> }) {
  const params = await searchParams
  const q = typeof params.q === 'string' ? params.q.trim().slice(0,100) : ''
  const { data: { user } } = await (await createClient()).auth.getUser()
  const db = tryCreateAdminClient()
  if (!db) return <p className="p-10">Researchers couldn’t load. Please try again.</p>
  const view = typeof params.view === 'string' && Object.hasOwn(views, params.view) && (user || params.view !== 'following') ? params.view : 'active'
  const page = Math.max(1,Math.min(10000, Math.floor(Number(params.page)) || 1))
  const size = 24
  const start = (page-1)*size
  const follows = user ? await db.from('follows').select('following_id').eq('follower_id', user.id) : null
  const following = new Set(follows?.data?.map(f=>f.following_id))
  let query = db.from('research_people').select('id,username,display_name,university,github_username,bio,answers,accepted,projects,teams,followers',{count:'exact'})
  if (q) query = query.ilike('searchable','%'+q.replace(/[\\%_]/g,'\\$&')+'%')
  if (view==='helpers') query = query.gt('answers',0).order('accepted',{ascending:false}).order('answers',{ascending:false})
  if (view==='authors') query = query.gt('projects',0).order('projects',{ascending:false})
  if (view==='teams') query = query.gt('teams',0)
  if (view==='following') query = query.in('id',[...following])
  const rows = view==='following' && !following.size ? { data:[], count:0, error:null } :
    await query.order('recent',{ascending:false,nullsFirst:false}).order('created_at',{ascending:false}).order('id').range(start,start+size-1)
  const ids = rows.data?.filter(p=>p.teams).map(p=>p.id) ?? []
  const [teams, standings] = await Promise.all([
    ids.length ? db.from('replication_members').select('user_id,subject').in('user_id',ids) : null,
    reputations(db, rows.data?.map(p=>p.id) ?? []),
  ])
  function href(tab: string, next=1) {
    const search = new URLSearchParams({view:tab})
    if (q) search.set('q',q)
    if (next>1) search.set('page',String(next))
    return '/community?'+search
  }
  return <main className="mx-auto px-4 py-10 max-w-5xl">
    <p className="text-xs uppercase text-teal-800 tracking-widest font-semibold">Open-source finance</p>
    <h1 className="text-5xl font-serif my-3">Researchers</h1>
    <p className="text-sm text-muted-foreground">Find people by name, university, bio, study or discussion. Follow them to see their public work on your Research Desk.</p>
    <div className="flex gap-5 my-5 flex-wrap">
      <Link href="/teams" className={link}>Join a replication team →</Link>
      <Link href="/forum?sort=open" className={link}>Unanswered questions →</Link>
      <Link href="/contributors" className={link}>Contributor leaderboard →</Link>
      <Link href={user?'/community/activity':'/login?next=/community'} className={link}>{user?'My activity feed':'Sign in to follow'} →</Link>
    </div>
    <CommunitySearch key={view} initialQuery={q} view={view}/>
    <nav aria-label="Researcher filters" className="flex gap-x-5 gap-y-1 flex-wrap border-b mt-5">
      {Object.entries(views).filter(([k])=>user || k!=='following').map(([key,label])=>
        <Link key={key} href={href(key)} aria-current={view===key?'page':undefined} className="text-sm py-2 border-b-2 border-transparent aria-[current=page]:border-brand-gold aria-[current=page]:font-semibold">{label}</Link>)}
    </nav>
    {rows.error || follows?.error || teams?.error ? <p role="alert" className="my-6">Some researchers couldn’t load. Please refresh.</p> : !rows.data?.length ?
      <p className="my-6 text-sm">{q?'No matches. Try a different name or topic.':view==='following'?'Follow a researcher to see them here.':'No researchers in this group yet.'} <Link href="/community" className={link}>See all researchers →</Link></p> :
      <p className="text-xs text-muted-foreground my-4">{start+1}–{start+rows.data.length} of {rows.count} · Public contributions</p>}
    <div className="grid md:grid-cols-2 gap-4">
      {rows.data?.map(p=><article key={p.id} className="bg-card border rounded-xl p-5 min-w-0">
        <div className="flex gap-3 items-start flex-wrap">
          <Link href={'/profile/'+encodeURIComponent(p.username)} className="flex gap-3 flex-1 min-w-32 items-center hover:underline">
            <Avatar username={p.username} displayName={p.display_name} githubUsername={p.github_username} size={38}/>
            <div className="min-w-0 break-words"><h2 className="font-medium">{p.display_name || p.username}</h2>
              <p className="text-xs text-muted-foreground">@{p.username}{p.university && ' · '+p.university}</p></div>
          </Link>
          {user && user.id!==p.id && !follows?.error && <FollowButton targetId={p.id} initialIsFollowing={following.has(p.id)} initialFollowerCount={p.followers} hideCount/>}
        </div>
        {standings.has(p.id) && <div className="mt-3"><Recognition row={standings.get(p.id)}/></div>}
        {p.bio && <p className="mt-3 text-sm text-muted-foreground line-clamp-2 break-words">{p.bio}</p>}
        <div className="flex gap-x-4 gap-y-1 flex-wrap mt-4 text-xs text-muted-foreground">
          <span>{p.answers} answers</span><span>{standings.get(p.id)?.n_accepted ?? 0} accepted</span><span>{p.projects} publications</span><span>{p.followers} followers</span>
        </div>
        {teams?.data?.filter(m=>m.user_id===p.id).slice(0,3).map(m=><Link key={m.subject} className={link+' block mt-3'} href={teamLink(m.subject)}>
          {paperFor(m.subject.split('/').pop())?.authors} team →</Link>)}
      </article>)}
    </div>
    <div className="flex gap-8 mt-6">
      {page>1 && <Link className={link} href={href(view,page-1)}>← Previous</Link>}
      {(rows.count??0)>start+size && <Link className={link} href={href(view,page+1)}>Next researchers →</Link>}
    </div>
  </main>
}
