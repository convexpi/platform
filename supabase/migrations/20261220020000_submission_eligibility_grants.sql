-- Supabase may grant EXECUTE directly to anon when a function is created.
-- Revoking PUBLIC alone leaves that explicit privilege intact.
begin;
revoke execute on function public.can_submit_to_cohort(uuid,uuid) from public, anon;
grant execute on function public.can_submit_to_cohort(uuid,uuid) to authenticated, service_role;
notify pgrst, 'reload schema';
commit;
