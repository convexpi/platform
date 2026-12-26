-- Private question follows and in-app alerts. No chat history or vote identities.
create table public.forum_subscriptions (
  user_id uuid not null references auth.users on delete cascade,
  question_id uuid not null references public.forum_entries on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, question_id)
);
create index forum_subscribed_question on public.forum_subscriptions (question_id);
create table public.forum_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  question_id uuid not null references public.forum_entries on delete cascade,
  answer_id uuid not null references public.forum_entries on delete cascade,
  type text not null check (type in ('forum_reply', 'forum_accepted')),
  payload jsonb not null,
  read boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, answer_id, type)
);
create index forum_alerts_recent on public.forum_alerts (user_id, created_at desc);
create index forum_alerts_answer on public.forum_alerts (answer_id);
create index forum_alerts_thread on public.forum_alerts (question_id);
alter table public.forum_subscriptions enable row level security;
alter table public.forum_alerts enable row level security;
revoke all on public.forum_subscriptions, public.forum_alerts from public, anon, authenticated;
grant select, delete on public.forum_subscriptions to authenticated;
grant select, update (read) on public.forum_alerts to authenticated;
grant select, insert, update, delete on public.forum_subscriptions, public.forum_alerts to service_role;
create policy "Subscribers read their own list" on public.forum_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Subscribers remove their own follows" on public.forum_subscriptions
  for delete to authenticated using (user_id = (select auth.uid()));
create policy "Readers see their own forum alerts" on public.forum_alerts
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Readers mark their own alerts" on public.forum_alerts
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.forum_alerts;
  end if;
end $$;

-- Only an answer accepted by a different member earns credit. Link the
-- ledger to the actual answer so removal (including cascades) revokes it.
alter table public.contributions add column forum_answer_id uuid
  references public.forum_entries(id) on delete cascade;
create index forum_credits on public.contributions(forum_answer_id) where forum_answer_id is not null;

create function public.forum_activity() returns trigger language plpgsql set search_path = '' as $$
declare
  q public.forum_entries%rowtype;
  answer_author uuid;
  actor text;
begin
  if tg_op = 'INSERT' then
    if new.kind = 'question' then
      insert into public.forum_subscriptions (user_id, question_id) values (new.author_id, new.id);
    elsif new.kind = 'answer' then
      select * into strict q from public.forum_entries where id = new.parent_id and kind = 'question';
      select username into actor from public.profiles where id = new.author_id;
      insert into public.forum_alerts (user_id, question_id, answer_id, type, payload)
        select s.user_id, q.id, new.id, 'forum_reply',
          jsonb_build_object('title', q.title, 'actor', actor, 'question', q.id, 'answer', new.id)
        from public.forum_subscriptions s
        where s.question_id = q.id and s.user_id <> new.author_id;
    end if;
    return new;
  end if;

  if new.accepted_id is not distinct from old.accepted_id then return new; end if;
  delete from public.forum_alerts where question_id = new.id and type = 'forum_accepted';
  delete from public.contributions where source_key = 'forum_accepted:' || new.id;
  if new.accepted_id is null then return new; end if;
  select author_id into strict answer_author from public.forum_entries
    where id = new.accepted_id and parent_id = new.id and kind = 'answer';
  if answer_author <> new.author_id then
    select username into actor from public.profiles where id = new.author_id;
    insert into public.forum_alerts (user_id, question_id, answer_id, type, payload)
      values (answer_author, new.id, new.accepted_id, 'forum_accepted',
        jsonb_build_object('title', new.title, 'actor', actor, 'question', new.id, 'answer', new.accepted_id));
    insert into public.contributions (user_id, kind, points, ref, detail, source_key, forum_answer_id)
      values (answer_author, 'forum_accepted', 5, new.id, 'Accepted forum answer',
        'forum_accepted:' || new.id, new.accepted_id);
  end if;
  return new;
end $$;

create trigger forum_post_activity after insert on public.forum_entries
  for each row execute function public.forum_activity();
create trigger forum_answer_activity after update of accepted_id on public.forum_entries
  for each row execute function public.forum_activity();

-- Existing questions count toward reputation without sending historical alerts.
insert into public.forum_subscriptions (user_id, question_id)
  select author_id, id from public.forum_entries where kind = 'question';
insert into public.contributions (user_id, kind, points, ref, detail, source_key, forum_answer_id)
  select a.author_id, 'forum_accepted', 5, q.id, 'Accepted forum answer', 'forum_accepted:' || q.id, a.id
  from public.forum_entries q join public.forum_entries a on a.id = q.accepted_id and a.parent_id = q.id
  where q.author_id <> a.author_id;

create or replace view public.contributor_reputation with (security_invoker = true) as
select
  coalesce(c.github_username, c.user_id::text)         as contributor,
  c.github_username,
  c.user_id,
  sum(c.points)::int                                   as reputation,
  count(*)::int                                        as n_contributions,
  count(*) filter (where c.kind = 'replication')::int  as n_replications,
  count(*) filter (where c.kind = 'wiki')::int         as n_wiki,
  count(*) filter (where c.kind = 'submission')::int   as n_submissions,
  count(*) filter (where c.kind = 'oos_survivor')::int as n_survivor,
  count(*) filter (where c.kind = 'ghost')::int        as n_ghost,
  count(*) filter (where c.kind = 'season_podium')::int as n_podium,
  max(c.created_at)                                    as last_at,
  count(*) filter (where c.kind = 'forum_accepted')::int as n_accepted
from public.contributions c
group by 1, 2, 3;

grant select on public.contributor_reputation to anon, authenticated;
notify pgrst, 'reload schema';
