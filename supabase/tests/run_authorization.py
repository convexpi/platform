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
    for _ in range(100):
        if subprocess.run(['docker', 'exec', name, 'pg_isready', '-U', 'postgres'],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0:
            break
        time.sleep(.2)
    else:
        raise RuntimeError('test database did not become ready')
    sql((ROOT / 'supabase/tests/bootstrap.sql').read_text())
    sql((ROOT / 'web/supabase/schema.sql').read_text())
    sql('grant usage on schema public to authenticated; grant select, insert on all tables in schema public to authenticated;')
    sql((ROOT / 'supabase/migrations/20261118000000_submission_authorization.sql').read_text())
    sql((ROOT / 'supabase/tests/authorization.sql').read_text())
finally:
    subprocess.run(['docker', 'rm', '-f', name], stdout=subprocess.DEVNULL)
