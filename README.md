# convexpi/platform

The ConvexPi web platform — hosted grading, leaderboards, competition management, and instructor tooling.

Built with Next.js, Supabase, and Vercel. Requires [convexpi-lab](https://github.com/convexpi/lab) grader worker for strategy evaluation.

## Stack

- **Frontend**: Next.js 15 (App Router), Tailwind CSS, shadcn/ui
- **Backend**: Supabase (Postgres + Auth + Realtime)
- **Grader**: Python Railway cron in `convexpi-lab` — drains pending submissions every five minutes
- **Deploy**: Vercel (web) + Railway (grader worker)

## Local development

```bash
cd web
cp .env.local.example .env.local   # fill in Supabase credentials
npm install
npm run dev
```

Run tests:

```bash
npm test          # unit tests (vitest)
npx playwright test  # e2e smoke tests
```

## Authorization rollout

Apply [20261118000000_submission_authorization.sql](supabase/migrations/20261118000000_submission_authorization.sql)
to the target Supabase database before deploying the updated submission API. The API
uses the migration's eligibility function for both browser sessions and API keys.
Existing privileged cohort memberships require a separate review; the migration
does not remove legitimate instructors or administrators.

The policy regression suite creates and removes a disposable PostgreSQL container:

```bash
python supabase/tests/run_authorization.py
```

CI runs this suite alongside the web checks. Coordinate rollout with the Lab worker's
`deploy/SECURITY.md`: hosted grading now requires a working isolated container runtime.

## License

MIT © Shane Conway
