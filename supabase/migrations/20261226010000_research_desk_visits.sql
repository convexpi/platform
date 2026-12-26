-- Retain only two snapshots of the available feed and qualified standings.
-- A page view does not imply that any particular story has been read.
create table public.research_desk_visits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  seen_at timestamptz not null,
  latest jsonb not null check (jsonb_typeof(latest) = 'object' and octet_length(latest::text) <= 131072),
  baseline jsonb not null check (jsonb_typeof(baseline) = 'object' and octet_length(baseline::text) <= 131072)
);
alter table public.research_desk_visits enable row level security;
revoke all on public.research_desk_visits from public, anon, authenticated;
grant select, insert, update (seen_at, latest, baseline) on public.research_desk_visits to authenticated;
create policy "Read own desk visit" on public.research_desk_visits
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Record own desk visit" on public.research_desk_visits
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Advance own desk visit" on public.research_desk_visits
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
