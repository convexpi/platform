"""Exercise RLS against disposable Postgres with local Supabase auth shims. Requires Docker."""
from pathlib import Path
import subprocess
import time
import uuid

ROOT = Path(__file__).resolve().parents[2]
name = 'convexpi-auth-test-' + uuid.uuid4().hex


def sql(text):
    subprocess.run(['docker', 'exec', '-i', name, 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1'],
                   input=text, text=True, check=True)


try:
    subprocess.run(['docker', 'run', '--rm', '-d', '--name', name,
                    '-e', 'POSTGRES_HOST_AUTH_METHOD=trust', 'postgres:16'], check=True)
    # Wait for the final TCP listener, skipping the temporary socket-only bootstrap server.
    for _ in range(100):
        if subprocess.run(['docker', 'exec', name, 'pg_isready', '-h', '127.0.0.1', '-U', 'postgres'],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0:
            break
        time.sleep(.2)
    else:
        raise RuntimeError('test database did not become ready')
    sql((ROOT / 'supabase/tests/bootstrap.sql').read_text())
    sql((ROOT / 'web/supabase/schema.sql').read_text())
    sql('grant usage on schema public to authenticated; grant select, insert on all tables in schema public to authenticated;')
    sql((ROOT / 'supabase/migrations/20261118000000_submission_authorization.sql').read_text())
    # Mirror Supabase's direct grant. PUBLIC revocation alone does not remove it.
    sql("grant execute on function public.can_submit_to_cohort(uuid,uuid) to anon;")
    grants = (ROOT / 'supabase/migrations/20261220020000_submission_eligibility_grants.sql').read_text()
    sql(grants)
    sql(grants)
    sql("""
        do $$ begin
          assert not has_function_privilege('anon','public.can_submit_to_cohort(uuid,uuid)','execute');
          assert has_function_privilege('authenticated','public.can_submit_to_cohort(uuid,uuid)','execute');
          assert has_function_privilege('service_role','public.can_submit_to_cohort(uuid,uuid)','execute');
        end $$;
    """)
    sql((ROOT / 'supabase/tests/authorization.sql').read_text())
finally:
    subprocess.run(['docker', 'rm', '-f', name], stdout=subprocess.DEVNULL)
