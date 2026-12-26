-- Run on a disposable test database. This transaction leaves no sample data.
begin;
do $$
declare
  asker uuid := gen_random_uuid();
  helper uuid := gen_random_uuid();
  watcher uuid := gen_random_uuid();
  question uuid;
  first_reply uuid;
  second_reply uuid;
  own_reply uuid;
begin
  insert into auth.users (id, email, raw_user_meta_data)
    select id, id::text || '@example.com', '{}'::jsonb from unnest(array[asker, helper, watcher]) id;
  insert into public.forum_entries(author_id, kind, area, title, body)
    values (asker, 'question', 'research', 'What is the comparison window?', 'Which dates?') returning id into question;
  assert exists (select from public.forum_subscriptions where user_id = asker and question_id = question);
  insert into public.forum_subscriptions (user_id, question_id) values (helper, question), (watcher, question);
  insert into public.forum_entries(author_id, kind, area, body) values (helper, 'chat', 'research', 'Welcome');
  assert not exists (select from public.forum_alerts where user_id in (asker, helper, watcher));
  insert into public.forum_entries(author_id, kind, area, parent_id, body)
    values (helper, 'answer', 'research', question, 'January through December') returning id into first_reply;
  assert (select count(*) from public.forum_alerts where answer_id = first_reply) = 2;
  assert not exists (select from public.forum_alerts where user_id = helper);
  delete from public.forum_subscriptions where user_id = watcher and question_id = question;
  insert into public.forum_entries(author_id, kind, area, parent_id, body)
    values (watcher, 'answer', 'research', question, 'Use complete years') returning id into second_reply;
  update public.forum_entries set accepted_id = first_reply where id = question;
  update public.forum_entries set accepted_id = first_reply where id = question;
  assert (select count(*) from public.forum_alerts where user_id = helper and type = 'forum_accepted') = 1;
  assert (select reputation from public.contributor_reputation where user_id = helper) = 5;
  update public.forum_entries set accepted_id = second_reply where id = question;
  assert not exists (select from public.contributions where user_id = helper);
  assert not exists (select from public.forum_alerts where user_id = helper and type = 'forum_accepted');
  assert (select n_accepted from public.contributor_reputation where user_id = watcher) = 1;
  update public.forum_entries set accepted_id = null where id = question;
  assert not exists (select from public.contributions where user_id = watcher);
  insert into public.forum_entries(author_id, kind, area, parent_id, body)
    values (asker, 'answer', 'research', question, 'I found the source.') returning id into own_reply;
  update public.forum_entries set accepted_id = own_reply where id = question;
  assert not exists (select from public.contributions where user_id = asker);
  assert not exists (select from public.forum_alerts where answer_id = own_reply and user_id in (asker, watcher));
  update public.forum_entries set accepted_id = first_reply where id = question;
  delete from public.forum_entries where id = first_reply;
  assert not exists (select from public.forum_alerts where answer_id = first_reply);
  assert not exists (select from public.contributions where user_id = helper);
  update public.forum_entries set accepted_id = second_reply where id = question;
  delete from public.forum_entries where id = question;
  assert not exists (select from public.forum_subscriptions where question_id = question);
  assert not exists (select from public.forum_alerts where question_id = question);
  assert not exists (select from public.contributions where user_id = watcher);
end $$;
rollback;
