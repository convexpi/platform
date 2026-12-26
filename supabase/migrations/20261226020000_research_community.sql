-- The server authenticates authors and resolves published research paths.
-- No direct browser grants, even for reading voter or reporter identities.
create table public.forum_entries (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('question','answer','chat')),
  area text not null check (area in ('start','research','code','competition')),
  parent_id uuid references public.forum_entries on delete cascade,
  accepted_id uuid references public.forum_entries on delete set null,
  subject text check (char_length(subject) <= 512),
  title text,
  body text not null check (char_length(trim(body)) between 1 and 4000),
  created_at timestamptz not null default now(),
  check ((kind = 'answer') = (parent_id is not null)),
  check ((kind = 'question') = (title is not null)),
  check (title is null or char_length(trim(title)) between 8 and 160),
  check (kind = 'question' or (subject is null and accepted_id is null)),
  check (kind <> 'chat' or char_length(body) <= 800)
);
create index forum_recent on public.forum_entries (kind, created_at desc);
create index forum_area on public.forum_entries (area, kind, created_at desc);
create index forum_answers on public.forum_entries (parent_id);
create index forum_subject on public.forum_entries (subject) where subject is not null;
create index forum_by_author on public.forum_entries (author_id, created_at desc);

create table public.forum_votes (
  user_id uuid not null references auth.users on delete cascade,
  target text not null check (char_length(target) between 1 and 512),
  entry_id uuid references public.forum_entries on delete cascade,
  value smallint not null check (value in (-1,1)),
  primary key (user_id, target),
  check (case when entry_id is null then target ~ '^/(research|replications|papers|blog)/[a-zA-Z0-9._-]+$'
              else target = entry_id::text end)
);
create index forum_targets on public.forum_votes(target);
create table public.forum_reports (
  entry_id uuid not null references public.forum_entries on delete cascade,
  reporter_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key(entry_id, reporter_id)
);
alter table public.forum_entries enable row level security;
alter table public.forum_votes enable row level security;
alter table public.forum_reports enable row level security;

-- Enforce a single posting budget across application instances.
create function public.forum_post_limit() returns trigger language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.author_id::text, 17));
  if (select count(*) from public.forum_entries where author_id = new.author_id
      and created_at > now() - interval '1 minute'
      and (kind = 'chat') = (new.kind = 'chat')) >= (case when new.kind = 'chat' then 20 else 5 end)
    then raise exception 'forum_rate_limit'; end if;
  return new;
end $$;
create trigger forum_limit before insert on public.forum_entries
  for each row execute function public.forum_post_limit();

create view public.forum_scores with (security_invoker = true) as
  select target, sum(value)::int as score, count(*)::int as votes
  from public.forum_votes group by target;
create view public.forum_listing with (security_invoker = true) as
  select e.*, p.username, coalesce(s.score, 0) as score,
    (select count(*)::int from public.forum_entries a where a.parent_id = e.id) as answers
  from public.forum_entries e left join public.profiles p on p.id = e.author_id
  left join public.forum_scores s on s.target = e.id::text;
revoke all on public.forum_entries, public.forum_votes, public.forum_reports,
  public.forum_listing, public.forum_scores from public, anon, authenticated;
grant select, insert, update, delete on public.forum_entries, public.forum_votes, public.forum_reports to service_role;
grant select on public.forum_listing, public.forum_scores to service_role;
