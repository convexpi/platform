-- Public participation is moderated through the same questions and replies as the forum.
-- Multiple people can work on a check independently. Leaving keeps published work intact.
create table public.replication_members (
  subject text not null check (subject ~ '^/replications/[a-z0-9_]+$'),
  user_id uuid not null references auth.users on delete cascade,
  task text not null check (task in ('baseline','inputs','stress')),
  joined_at timestamptz not null default now(),
  primary key (subject, user_id)
);
create index replication_by_member on public.replication_members(user_id);
alter table public.replication_members enable row level security;
revoke all on public.replication_members from public, anon, authenticated;
grant select, insert, update, delete on public.replication_members to service_role;

alter table public.forum_entries add column replication_task text
  check (replication_task is null or (
    replication_task in ('baseline','inputs','stress') and kind='question' and area='research'
    and subject is not null and subject ~ '^/replications/[a-z0-9_]+$'
  ));
create function public.require_replication_member() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform 1 from public.replication_members
    where user_id=new.author_id and subject=new.subject and task=new.replication_task for share;
  if not found then raise exception 'task_changed'; end if;
  return new;
end $$;
create trigger replication_member_check before insert on public.forum_entries
  for each row when (new.replication_task is not null) execute function public.require_replication_member();

-- Only released work, current team rosters and public forum posts belong here.
create view public.research_activity with (security_invoker=true) as
select e.id, e.author_id, e.created_at, coalesce(q.title,e.title) as title,
  coalesce(q.subject,e.subject) as subject, coalesce(e.parent_id,e.id) as thread_id,
  case when e.replication_task is not null then 'result' else e.kind end as kind,
  q.accepted_id=e.id as accepted, null::text as slug
from public.forum_entries e left join public.forum_entries q on e.parent_id=q.id
where e.kind in ('question','answer')
union all
select id,author_id,published_at,title,null,null,'project',false,slug
from public.posts where status='published' and published_at <= now();

create view public.research_people with (security_invoker=true) as
select p.id,p.username,p.display_name,p.university,p.github_username,p.bio,p.created_at,
  concat_ws(' ',p.username,p.display_name,p.university,p.github_username,p.bio,a.titles,t.subjects) as searchable,
  a.recent, coalesce(a.answers,0) answers, coalesce(a.accepted,0) accepted,
  coalesce(a.projects,0) projects, coalesce(t.teams,0) teams,
  (select count(*) from public.follows f where f.following_id=p.id) followers
from public.profiles p
left join (
  select author_id, max(created_at) recent, count(*) filter (where kind='answer') answers,
    count(*) filter (where accepted) accepted, count(*) filter (where kind in ('result','project')) projects,
    string_agg(title || ' ' || coalesce(replace(subject,'_',' '),''),' ') titles
  from public.research_activity group by author_id
) a on a.author_id=p.id
left join (
  select user_id,count(*) teams,string_agg(replace(subject,'_',' '),' ') subjects
  from public.replication_members group by user_id
) t on t.user_id=p.id;

-- The server supplies the authenticated viewer ID. A post matching several
-- reasons appears once. No chat, reports, votes or private profile data.
create function public.network_activity(viewer uuid)
returns table(id uuid, created_at timestamptz, username text, title text,
  subject text, thread_id uuid, kind text, accepted boolean, slug text, reason text)
language sql stable security invoker set search_path='' as $$
  select a.id,a.created_at,p.username::text,a.title::text,a.subject,a.thread_id,a.kind,a.accepted,a.slug,
    case when m.user_id is not null then 'Team'
      when s.user_id is not null then 'Question you follow' else 'Researcher you follow' end
  from public.research_activity a
    join public.profiles p on p.id=a.author_id
    left join public.replication_members m on m.user_id=viewer and m.subject=a.subject
    left join public.forum_subscriptions s on s.user_id=viewer and s.question_id=a.thread_id
    left join public.follows f on f.follower_id=viewer and f.following_id=a.author_id
  where a.author_id<>viewer and (m.user_id is not null or s.user_id is not null or f.following_id is not null)
  order by a.created_at desc,a.id
$$;
revoke all on public.research_people,public.research_activity from public, anon, authenticated;
grant select on public.research_people,public.research_activity to service_role;
revoke all on function public.network_activity(uuid) from public, anon, authenticated;
grant execute on function public.network_activity(uuid) to service_role;
notify pgrst,'reload schema';
