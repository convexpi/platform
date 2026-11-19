-- Membership is granted by trusted invitation handling or by joining an active public competition.
create or replace function public.can_submit_to_cohort(p_cohort_id uuid, p_user_id uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.cohorts c
    where c.id = p_cohort_id
      and (p_user_id = auth.uid() or auth.role() = 'service_role')
      and c.status = 'active'
      and (c.start_date is null or c.start_date <= now())
      and (c.end_date is null or c.end_date > now())
      and (c.owner_id = p_user_id
        or exists (select 1 from public.cohort_members m where m.cohort_id = c.id and m.user_id = p_user_id)
        or (c.type = 'competition' and c.visibility = 'public'))
  );
$$;
revoke all on function public.can_submit_to_cohort(uuid, uuid) from public;
grant execute on function public.can_submit_to_cohort(uuid, uuid) to authenticated, service_role;

drop policy if exists "members_self_join" on public.cohort_members;
create policy "members_self_join" on public.cohort_members for insert to authenticated
  with check (user_id = auth.uid() and role = 'member' and exists (
    select 1 from public.cohorts c where c.id = cohort_id
      and c.type = 'competition' and c.visibility = 'public'
      and public.can_submit_to_cohort(c.id, auth.uid())
  ));

drop policy if exists "submissions_own_insert" on public.submissions;
create policy "submissions_own_insert" on public.submissions for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending'
    and public.can_submit_to_cohort(cohort_id, auth.uid()));
