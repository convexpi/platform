-- Disposable local stack only.
begin;
do $$
declare
  writer uuid := gen_random_uuid();
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();
  post uuid;
  ordinary uuid;
  review uuid;
  evidence text := 'Checked the dates, row count and displayed precision.';
  study text := '/replications/amihud_illiquidity';
begin
  assert not has_table_privilege('anon','public.replication_reviews','select');
  assert not has_table_privilege('authenticated','public.replication_reviews','select');
  assert has_table_privilege('service_role','public.replication_reviews','select');
  insert into auth.users (id,email,raw_user_meta_data)
    select id,id::text||'@example.com','{}'::jsonb from unnest(array[writer,a,b,c]) id;
  insert into public.replication_members(user_id,subject,task) values(writer,study,'baseline');
  insert into public.forum_entries(author_id,kind,area,title,body,subject,replication_task)
    values(writer,'question','research','My result',evidence,study,'baseline') returning id into post;
  insert into public.forum_entries(author_id,kind,area,title,body,subject)
    values(writer,'question','research','Other question',evidence,study) returning id into ordinary;
  begin
    insert into public.forum_entries(author_id,kind,area,parent_id,body,review_outcome)
      values(writer,'answer','research',post,evidence,'matched');
    assert false;
  exception when raise_exception then assert sqlerrm='invalid_review_target'; end;
  begin
    insert into public.forum_entries(author_id,kind,area,parent_id,body,review_outcome)
      values(a,'answer','research',ordinary,evidence,'different');
    assert false;
  exception when raise_exception then assert sqlerrm='invalid_review_target'; end;
  insert into public.forum_entries(author_id,kind,area,parent_id,body)
    values(a,'answer','research',post,'Please share the input dates.');
  assert (select reviews=0 from public.replication_reviews where id=post);
  insert into public.forum_entries(author_id,kind,area,parent_id,body,review_outcome)
    values(a,'answer','research',post,evidence,'matched') returning id into review;
  begin
    insert into public.forum_entries(author_id,kind,area,parent_id,body,review_outcome)
      values(a,'answer','research',post,evidence,'different');
    assert false;
  exception when unique_violation then null; end;
  insert into public.forum_entries(author_id,kind,area,parent_id,body,review_outcome)
    values(b,'answer','research',post,evidence,'different'),(c,'answer','research',post,evidence,'blocked');
  update public.forum_entries set accepted_id=review where id=post;
  assert (select matched=1 and different=1 and blocked=1 and reviews=3 from public.replication_reviews where id=post);
  assert (select review_outcome='matched' from public.forum_listing where id=review);
  assert exists(select from public.forum_alerts where answer_id=review and user_id=writer and type='forum_reply');
  delete from public.forum_entries where id=review;
  assert (select matched=0 and reviews=2 from public.replication_reviews where id=post);
  assert not exists(select from public.forum_alerts where answer_id=review);
  delete from public.forum_entries where id=post;
  assert not exists(select from public.replication_reviews where id=post);
end $$;
rollback;
