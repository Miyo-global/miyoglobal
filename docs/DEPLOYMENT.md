# Deployment: MIYO beta

The beta runs at https://beta.miyoglobal.com from the `beta` branch of `Miyo-global/miyoglobal`.
Nothing in this document touches production (`main`, www.miyoglobal.com, adm.miyoglobal.com) or the staging site.

## Where it runs

| Item | Value |
| --- | --- |
| Vercel team | `miyogloball` |
| Vercel project | `miyoglobal-beta` (only this project builds the `beta` branch) |
| Domain | beta.miyoglobal.com |
| Build | `npm run build:vercel` (see `vercel.json`) |
| Build guard | `ignoreCommand` skips the build unless the git branch equals `NEXT_PUBLIC_ENV` (`beta`) |
| Region | `iad1` |

## Database

The hosted beta uses its own Postgres database: Neon project `miyoglobal-beta-app`. That database is used for nothing else, and the `DATABASE_URL` on this Vercel project is never read.

1. `BETA_DATABASE_URL` (pooled, `pgbouncer=true`) and `BETA_DIRECT_URL` (direct, for schema changes) are set on the Vercel project.
2. `scripts/vercel-build.ts` writes `prisma/schema.postgres.prisma` from `prisma/schema.prisma`, runs `prisma/postgres-prepush.sql` (idempotent: adds new unique columns and their indexes before the push), then `prisma db push` (it never drops data and is never given `--accept-data-loss`), and seeds only when the database is empty. It then runs `scripts/fixture-update.ts` twice: once to print what it would add, once with `--apply`. That step never deletes and is a no-op when nothing is new. There is no reseed switch.
3. Uploads (pitch videos, posters, documents) are stored in the `MediaObject` table, so every server instance sees them.
4. Without `BETA_DATABASE_URL`, the build falls back to a bundled SQLite demo copy per instance. Saves do not persist in that mode.

Local development and the test suites still use SQLite. To run the browser suite against Postgres, export both `BETA_*` variables and generate the Postgres client with `npx prisma generate --schema prisma/schema.postgres.prisma`.

## Environment variables (beta project)

Names only. Never commit values. Placeholders are in `.env.example`.

| Name | Beta value | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_ENV` | `beta` | Also drives the build guard |
| `SESSION_SECRET` | 32+ random characters | Signs session and beta-pass cookies |
| `DEMO_LOGIN_ENABLED` | `true` | The 15 sample people. Any other value also ends their sessions |
| `DEMO_TOOLS_ENABLED` | unset | Keeps `/api/dev/*` and `/dev/components` off on the hosted beta |
| `ACCOUNTS_ENABLED` and the account settings | unset | Verified sign-in stays closed. Full list in `docs/SELECT_PRIVATE_BETA.md` |
| `BETA_ACCESS_CODE` | a shared code | Turns on the private-testing gate. Unset = open |
| `PAYMENTS_PROVIDER` | unset (`mock`) | There is no live gateway in the code |
| `PILOT_OPERATIONS_ENABLED`, `CRON_SECRET` | see `docs/PILOT_OPERATIONS.md` | Paid pilot: manual invoices and receipts, daily job |
| `AI_PROVIDER`, `VERIFICATION_PROVIDER`, `STORAGE_PROVIDER`, `ATS_WEBHOOK_MODE`, `NOTIFY_CHANNELS` | unset (mock / local / in-app) | |

## Private testing boundary

When `BETA_ACCESS_CODE` is set, `src/proxy.ts` sends every page to `/beta-access` and returns 401 `BETA_ACCESS_REQUIRED` for APIs until the visitor enters the code. A correct code sets a signed, httpOnly `miyo_beta_pass` cookie for 14 days. Attempts are rate limited per IP; the code is compared in constant time. `/api/health` and `/robots.txt` stay open for monitoring.

To change who has access, change the code in Vercel and redeploy; old passes stay valid until they expire, so also rotate `SESSION_SECRET` to revoke everyone at once.

## Release steps

1. On a feature branch from `origin/beta`: `npm run lint`, `npx tsc --noEmit`, `npm test`, `npx next build`, Playwright desktop and mobile.
2. Check the outgoing diff: `git log origin/beta..HEAD`, `git diff --stat origin/beta..HEAD`, a secret scan of the diff.
3. Push the feature branch, open one pull request into `beta`, merge the tested head with a merge commit (never force).
4. Watch the Vercel deployment for `miyoglobal-beta` until it is Ready.
5. Check `https://beta.miyoglobal.com/api/health`: `status: ok`, `env: beta`, the new commit, `payments: mock`.
6. Browser check of the journeys in `qa/BROWSER_VERIFICATION.md`.

## Rollback

In Vercel, promote the previous Ready deployment of `miyoglobal-beta` (instant). For a code rollback, push a revert commit to `beta`; do not rewrite history.

The schema changes of 16 and 17 Dec 2026 only add tables and columns, so the build before them still runs on the new database. Rolling back code does not undo the added sample data, and does not need to.

## Health check

`GET /api/health` returns `{ status, env, commit, database, payments }` with no personal data. It is excluded from the access gate.
