# MIYO Global · Beta

Hiring for India and the UAE. A company gives MIYO one role and our recruiters introduce 3 to 5 screened people (MIYO Select), or the company watches short pitches and asks for introductions itself. Candidates record a pitch for free and choose what is shared. Served at https://beta.miyoglobal.com.

Every external service runs as a mock (AI, company verification, payments, storage, ATS webhooks, notifications). No keys are needed. Checkout is a test checkout: no real payment is taken, and only the published test cards are accepted.

## Run locally

```bash
npm run setup      # install, write .env.local, migrate, render sample media, seed
npm run dev        # http://localhost:3000
npm run db:reset   # back to the seed state
npm run verify     # lint, typecheck, unit tests, build, Playwright (desktop + mobile)
```

Requires Node.js 20 or newer. The sample clips are rendered with `ffmpeg-static`.

## Demo access

If the hosted beta asks for an access code, ask the MIYO team for it (see `BETA_ACCESS_CODE` in `docs/DEPLOYMENT.md`).

Sign in, then pick one of the 15 fictional people under "Explore with sample data": 7 candidates, 6 company members, 2 on the MIYO desk. Test payments: card `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined, UPI `success@miyo` or `failure@miyo`.

Real accounts (email and password, Google, X) are separate and closed by default. See `docs/SELECT_PRIVATE_BETA.md`.

## Layout

- `src/app` routes: public pages, `/login`, `/onboarding`, `/c` candidate, `/r` recruiter, `/admin` desk, `/api`
- `src/server` services, adapters (mock by default), seed, serializers (blind-first view in `serializers/candidate.ts`)
- `src/lib` pure logic: fit score, pay band, money, dates, tax
- `prisma` schema and migrations (SQLite)
- `e2e` Playwright specs (09 is Select, 13 security and system states, 14 the route sweep, 15 verified accounts)
- `qa/QA_REPORT.md` latest QA run, `qa/SECURITY_REPORT.md`, `qa/BROWSER_VERIFICATION.md`
- `docs/prd` product requirements, `docs/BUILD_PLAN.md`, `docs/IMPLEMENTATION_CHECKLIST.md`, `docs/ROUTE_COVERAGE.md`, `docs/DEPLOYMENT.md`

## Deployment

`vercel.json` runs `npm run build:vercel`. With `BETA_DATABASE_URL` set it adds schema changes and sample data to the shared Postgres database without deleting anything. Without it, each server instance uses a bundled SQLite copy that does not keep changes. Builds run only when the branch matches `NEXT_PUBLIC_ENV` (`beta`).

Environment variables are listed in `.env.example`. The beta project needs `SESSION_SECRET` (32+ random characters) and `DEMO_LOGIN_ENABLED=true`, and should set `BETA_ACCESS_CODE` to keep demo logins private. Full steps, the database isolation and rollback are in `docs/DEPLOYMENT.md`. `GET /api/health` reports env, commit and that payments are mock.
