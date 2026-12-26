-- Each check is a forum answer, so moderation, reply alerts and removal
-- work as they do for the rest of the discussion.
alter table public.forum_entries add column review_outcome text
  check (review_outcome is null or (
    kind='answer' and review_outcome in ('matched','different','blocked')
    and char_length(btrim(body)) >= 30
  ));
create unique index one_review_per_result on public.forum_entries(parent_id, author_id)
  where review_outcome is not null;

create function public.require_replication_result() returns trigger
language plpgsql set search_path='' as $$
begin
  perform 1 from public.forum_entries q
    where q.id=new.parent_id and q.replication_task is not null
      and q.author_id<>new.author_id and q.area=new.area for share;
  if not found then raise exception 'invalid_review_target'; end if;
  return new;
end $$;
create trigger review_target before insert or update of parent_id,author_id,area,review_outcome
  on public.forum_entries for each row when (new.review_outcome is not null)
  execute function public.require_replication_result();

-- Keep the existing column order and append both pieces of replication metadata.
create or replace view public.forum_listing with (security_invoker=true) as
select e.id,e.author_id,e.kind,e.area,e.parent_id,e.accepted_id,e.subject,e.title,e.body,e.created_at,
  p.username,coalesce(s.score,0) score,
  (select count(*)::int from public.forum_entries a where a.parent_id=e.id) answers,
  e.replication_task,e.review_outcome
from public.forum_entries e left join public.profiles p on p.id=e.author_id
left join public.forum_scores s on s.target=e.id::text;

create view public.replication_reviews with (security_invoker=true) as
select q.id,q.author_id,q.subject,q.title,q.created_at,q.replication_task,p.username,
  count(*) filter (where a.review_outcome='matched')::int as matched,
  count(*) filter (where a.review_outcome='different')::int as different,
  count(*) filter (where a.review_outcome='blocked')::int as blocked,
  count(a.review_outcome)::int as reviews
from public.forum_entries q left join public.profiles p on p.id=q.author_id
left join public.forum_entries a on a.parent_id=q.id and a.review_outcome is not null
where q.replication_task is not null group by q.id,p.username;
revoke all on public.replication_reviews, public.forum_listing from public, anon, authenticated;
grant select on public.replication_reviews, public.forum_listing to service_role;
notify pgrst,'reload schema';
