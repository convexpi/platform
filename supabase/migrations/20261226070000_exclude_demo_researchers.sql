-- Keep demo submissions available for teaching and benchmarking. Resolve the
-- original demo cohort once, so public queries never read auth or match names.
create table public.research_system_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.research_system_accounts enable row level security;
revoke all on public.research_system_accounts from public, anon, authenticated;
grant select on public.research_system_accounts to service_role;
insert into public.research_system_accounts(user_id)
  select id from auth.users
  where lower(email) like '%@openquant.local'
    and created_at >= timestamptz '2026-06-13 18:20:00+00'
    and created_at < timestamptz '2026-06-13 18:21:00+00';

-- The competition seed script can recreate the baseline after migration.
create view public.research_exclusions with (security_invoker=true) as
  select user_id from public.research_system_accounts
  union all select '00000000-0000-0000-0000-000000000001'::uuid;

alter view public.research_people rename to research_people_all;
alter view public.research_reputation rename to research_reputation_all;
alter view public.research_credits rename to research_credits_all;

create view public.research_people with (security_invoker=true) as
  select p.* from public.research_people_all p
  where not exists(select from public.research_exclusions x where x.user_id=p.id);
create view public.research_reputation with (security_invoker=true) as
  select r.* from public.research_reputation_all r
  where not exists(select from public.research_exclusions x where x.user_id=r.user_id);
create view public.research_credits with (security_invoker=true) as
  select c.* from public.research_credits_all c
  where not exists(select from public.research_exclusions x where x.user_id=c.author_id);

revoke all on public.research_exclusions, public.research_people, public.research_reputation,
  public.research_credits from public, anon, authenticated;
grant select on public.research_exclusions, public.research_people, public.research_reputation,
  public.research_credits to service_role;
notify pgrst, 'reload schema';
