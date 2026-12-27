-- Disposable database only. Test live vote changes, overlapping awards and removals.
begin;
do $$
declare
  asker uuid:=gen_random_uuid();
  helper uuid:=gen_random_uuid();
  reader uuid:=gen_random_uuid();
  critic uuid:=gen_random_uuid();
  thread uuid;
  reply uuid;
  self_reply uuid;
  findings uuid;
  reviewer uuid;
  view_name text;
begin
  foreach view_name in array array['public.research_credits','public.research_reputation'] loop
    assert not has_table_privilege('anon',view_name,'select');
    assert not has_table_privilege('authenticated',view_name,'select');
    assert has_table_privilege('service_role',view_name,'select');
  end loop;
  insert into auth.users (id,email,raw_user_meta_data)
    select id,id::text||'@example.com','{}'::jsonb from unnest(array[asker,helper,reader,critic]) id;
  insert into public.forum_entries(author_id,kind,area,title,body)
    values(asker,'question','research','Which sample works?', 'Do we have data?') returning id into thread;
  insert into public.forum_entries(author_id,kind,area,parent_id,body)
    values(helper,'answer','research',thread,'This sample.') returning id into reply;
  insert into public.forum_entries(author_id,kind,area,parent_id,body)
    values(asker,'answer','research',thread,'My own answer.') returning id into self_reply;
  insert into public.forum_votes(user_id,target,entry_id,value) values
    (reader,self_reply::text,self_reply,1),(critic,self_reply::text,self_reply,1),
    (helper,reply::text,reply,1),(reader,reply::text,reply,1);
  assert not exists(select from public.research_credits where thread_id=thread);
  insert into public.forum_votes(user_id,target,entry_id,value) values(asker,reply::text,reply,1);
  assert (select reputation=3 and n_popular=1 from public.research_reputation where user_id=helper);
  update public.forum_entries set accepted_id=reply where id=thread;
  assert (select reputation=5 and n_popular=1 and n_accepted=1 and n_contributions=1
    from public.research_reputation where user_id=helper);
  update public.forum_entries set accepted_id=null where id=thread;
  assert (select reputation=3 from public.research_reputation where user_id=helper);
  insert into public.forum_votes(user_id,target,entry_id,value) values(critic,reply::text,reply,-1);
  assert not exists(select from public.research_reputation where user_id=helper);
  delete from public.forum_votes where user_id=critic and entry_id=reply;
  insert into public.replication_members values('/replications/amihud_illiquidity',asker,'stress',now());
  insert into public.forum_entries(author_id,kind,area,title,body,subject,replication_task)
    values(asker,'question','research','A result for review','Here is my work','/replications/amihud_illiquidity','stress') returning id into findings;
  insert into public.forum_entries(author_id,kind,area,parent_id,body,review_outcome)
    values(helper,'answer','research',findings,'Different dates gave me different results.','different') returning id into reviewer;
  assert (select reputation=3 and n_reviews=1 from public.research_reputation where user_id=helper);
  delete from public.forum_entries where id=thread;
  assert (select reputation=0 and n_reviews=1 from public.research_reputation where user_id=helper);
  delete from public.forum_entries where id=reviewer;
  assert not exists(select from public.research_reputation where user_id=helper);
end $$;
rollback;
