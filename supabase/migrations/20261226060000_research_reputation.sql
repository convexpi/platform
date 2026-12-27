-- Read-only projections. A changed vote, unaccept or removal is reflected
-- immediately. Never copy voter identities or create a second acceptance award.
create view public.research_credits with (security_invoker=true) as
with scores as (
  select v.entry_id, sum(v.value)::int as score
  from public.forum_votes v join public.forum_entries e on e.id=v.entry_id
  where e.kind='answer' and v.user_id<>e.author_id
  group by v.entry_id
)
select a.author_id, p.username, a.id as answer_id, a.created_at,
  q.id as thread_id, q.title, q.subject, a.review_outcome,
  coalesce(q.accepted_id=a.id,false) as accepted, coalesce(s.score,0) as score,
  case when q.accepted_id=a.id then 5 when s.score>=2 then 3 else 0 end as points
from public.forum_entries a join public.forum_entries q on q.id=a.parent_id
left join scores s on s.entry_id=a.id
left join public.profiles p on p.id=a.author_id
where a.kind='answer' and q.kind='question' and q.author_id<>a.author_id
  and (q.accepted_id=a.id or s.score>=2 or a.review_outcome is not null);

-- Accepted answers already earn five in the ledger. Count only the additional
-- three-point answers here. An editable GitHub handle never claims another
-- account's points. Unlinked GitHub work stays credited to its original handle.
create view public.research_reputation with (security_invoker=true) as
with base as (
  select user_id, case when user_id is null then github_username end as github_username,
    sum(reputation)::int as reputation, sum(n_contributions)::int as n_contributions,
    sum(n_accepted)::int as n_accepted, sum(n_replications)::int as n_replications,
    sum(n_wiki)::int as n_wiki, sum(n_submissions)::int as n_submissions,
    sum(n_survivor)::int as n_survivor, sum(n_ghost)::int as n_ghost, sum(n_podium)::int as n_podium
  from public.contributor_reputation
  where user_id is not null or github_username is not null
  group by 1,2
), peer as (
  select author_id, count(*) filter(where points=3)::int as n_endorsed,
    count(*) filter(where review_outcome is not null)::int as n_reviews,
    count(*) filter(where score>=2)::int as n_popular,
    count(*) filter(where not accepted)::int as additional
  from public.research_credits group by author_id
)
select coalesce(b.user_id::text,c.author_id::text,'github:'||b.github_username) as contributor,
  coalesce(b.user_id,c.author_id) as user_id, b.github_username,
  coalesce(b.reputation,0) + 3*coalesce(c.n_endorsed,0) as reputation,
  coalesce(b.n_contributions,0) + coalesce(c.additional,0) as n_contributions,
  coalesce(b.n_accepted,0) as n_accepted, coalesce(c.n_reviews,0) as n_reviews,
  coalesce(c.n_popular,0) as n_popular, coalesce(c.n_endorsed,0) as n_endorsed,
  coalesce(b.n_replications,0) as n_replications, coalesce(b.n_wiki,0) as n_wiki,
  coalesce(b.n_submissions,0) as n_submissions, coalesce(b.n_survivor,0) as n_survivor,
  coalesce(b.n_ghost,0) as n_ghost, coalesce(b.n_podium,0) as n_podium
from base b full join peer c on b.user_id=c.author_id;

revoke all on public.research_credits, public.research_reputation from public, anon, authenticated;
grant select on public.research_credits, public.research_reputation to service_role;
notify pgrst, 'reload schema';
