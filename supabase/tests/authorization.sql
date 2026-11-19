-- Run after schema.sql + migrations in an isolated database with Supabase auth helpers.
begin;
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-000000000001', 'owner@example.invalid', '{}'),
 ('00000000-0000-0000-0000-000000000002', 'entrant@example.invalid', '{}');
insert into public.cohorts (id, slug, name, owner_id, type, visibility, status) values
 ('10000000-0000-0000-0000-000000000001', 'private-class', 'Private', '00000000-0000-0000-0000-000000000001', 'classroom', 'private', 'active'),
 ('10000000-0000-0000-0000-000000000002', 'open-comp', 'Open', '00000000-0000-0000-0000-000000000001', 'competition', 'public', 'active'),
 ('10000000-0000-0000-0000-000000000003', 'closed-comp', 'Closed', '00000000-0000-0000-0000-000000000001', 'competition', 'public', 'ended');
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
do $$
begin
  if public.can_submit_to_cohort('10000000-0000-0000-0000-000000000001', auth.uid()) then
    raise exception 'private cohort accepted nonmember';
  end if;
  if public.can_submit_to_cohort('10000000-0000-0000-0000-000000000003', auth.uid()) then
    raise exception 'ended competition accepted submission';
  end if;
  if not public.can_submit_to_cohort('10000000-0000-0000-0000-000000000002', auth.uid()) then
    raise exception 'open competition rejected entrant';
  end if;
  begin
    insert into public.cohort_members(cohort_id,user_id,role) values
      ('10000000-0000-0000-0000-000000000001', auth.uid(), 'owner');
    raise exception 'privilege escalation succeeded';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.cohort_members(cohort_id,user_id,role) values
      ('10000000-0000-0000-0000-000000000001', auth.uid(), 'member');
    raise exception 'private invitation bypass succeeded';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.cohort_members(cohort_id,user_id,role) values
      ('10000000-0000-0000-0000-000000000002', auth.uid(), 'admin');
    raise exception 'public cohort privilege escalation succeeded';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.submissions(cohort_id,user_id,strategy_name,code) values
      ('10000000-0000-0000-0000-000000000001', auth.uid(), 'unauthorized', 'class MyStrategy: pass');
    raise exception 'direct unauthorized submission succeeded';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.submissions(cohort_id,user_id,strategy_name,code,status) values
      ('10000000-0000-0000-0000-000000000002', auth.uid(), 'forged', 'class MyStrategy: pass', 'completed');
    raise exception 'direct completed submission succeeded';
  exception when insufficient_privilege then null; end;
end $$;
insert into public.cohort_members(cohort_id,user_id,role) values
 ('10000000-0000-0000-0000-000000000002', auth.uid(), 'member');
insert into public.submissions(cohort_id,user_id,strategy_name,code) values
 ('10000000-0000-0000-0000-000000000002', auth.uid(), 'allowed', 'class MyStrategy: pass');
reset role;
-- Simulate the trusted invitation action granting only member privileges.
insert into public.cohort_members(cohort_id,user_id,role) values
 ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'member');
set local role authenticated;
insert into public.submissions(cohort_id,user_id,strategy_name,code) values
 ('10000000-0000-0000-0000-000000000001', auth.uid(), 'invited', 'class MyStrategy: pass');
reset role;
update public.cohorts set end_date = now() - interval '1 second' where slug='open-comp';
set local role authenticated;
do $$ begin
  if public.can_submit_to_cohort('10000000-0000-0000-0000-000000000002', auth.uid()) then
    raise exception 'expired competition accepted member';
  end if;
end $$;
rollback;
