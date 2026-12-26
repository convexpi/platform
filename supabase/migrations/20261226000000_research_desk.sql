-- One row per preference so independent devices never overwrite an entire list.
create table public.research_desk_preferences (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('saved', 'topics')),
  value text not null check (char_length(trim(value)) > 0 and char_length(value) <= 512),
  created_at timestamptz not null default now(),
  primary key (user_id, kind, value),
  check (kind <> 'saved' or value ~ '^/(research|blog|projects|papers)/[a-zA-Z0-9._-]+$')
);
create index research_desk_recent on public.research_desk_preferences (user_id, created_at desc);
alter table public.research_desk_preferences enable row level security;
revoke all on public.research_desk_preferences from public, anon, authenticated;
grant select, delete, insert (user_id, kind, value) on public.research_desk_preferences to authenticated;
create policy "Read own research choices" on public.research_desk_preferences
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Save own research choices" on public.research_desk_preferences
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Remove own research choices" on public.research_desk_preferences
  for delete to authenticated using (user_id = (select auth.uid()));
