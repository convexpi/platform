begin;
do $$
declare
  seed_id uuid:=gen_random_uuid();
  member_id uuid:=gen_random_uuid();
  thread uuid;
begin
  assert not has_table_privilege('anon','public.research_system_accounts','select');
  assert not has_table_privilege('authenticated','public.research_exclusions','select');
  assert exists(select from public.research_exclusions where user_id='00000000-0000-0000-0000-000000000001');
  insert into auth.users(id,email,raw_user_meta_data)
    select id,id::text||'@example.com','{}'::jsonb from unnest(array[seed_id,member_id]) id;
  insert into public.research_system_accounts values(seed_id);
  insert into public.contributions(user_id,kind,points) values(seed_id,'submission',2),(member_id,'submission',2);
  insert into public.forum_entries(author_id,kind,area,title,body)
    values(member_id,'question','research','Which sample?', 'What are the dates?') returning id into thread;
  with a as (
    insert into public.forum_entries(author_id,kind,area,parent_id,body)
    values(seed_id,'answer','research',thread,'2010 through 2015') returning id
  ) update public.forum_entries set accepted_id=a.id from a where forum_entries.id=thread;
  assert exists(select from public.research_credits_all where author_id=seed_id);
  assert not exists(select from public.research_credits where author_id=seed_id);
  assert exists(select from public.research_people_all where id=seed_id);
  assert not exists(select from public.research_people where id=seed_id);
  assert not exists(select from public.research_reputation where user_id=seed_id);
  assert (select reputation=7 from public.contributor_reputation where user_id=seed_id);
  assert (select reputation=2 from public.research_reputation where user_id=member_id);
  assert exists(select from public.research_people where id=member_id);
end $$;
rollback;
