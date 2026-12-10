# MIYO Global · Beta

Video-first, blind-first hiring for India and the UAE. Candidates record a short pitch and prove skills; companies swipe a blind deck, spend unlocks to request matches, chat, interview and hire. Served at https://beta.miyoglobal.com.

Every external service runs as a mock (AI, company verification, payments, storage, ATS webhooks, notifications). No keys are needed.

## Run locally

```bash
npm run setup      # install, write .env.local, migrate, render sample media, seed
npm run dev        # http://localhost:3000
npm run db:reset   # back to the seed state
npm run verify     # lint, typecheck, unit tests, build, Playwright (desktop + mobile)
```

Requires Node.js 20 or newer. The sample clips are rendered with `ffmpeg-static`.

## Demo access

The sign-in page lists one-click quick-login cards for every seeded person: candidates (Ananya, Mohammed, Sameer and others), recruiters (Kavya at Northbridge Systems, Sneha at Kesari Fintech, Omar at Al Noor Logistics, Fatima, Rahul) and the MIYO desk (Divya, Yusuf). Test payments: card `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined, UPI `success@miyo` or `failure@miyo`.

## Layout

- `src/app` routes: public pages, `/login`, `/onboarding`, `/c` candidate, `/r` recruiter, `/admin` desk, `/api`
- `src/server` services, adapters (mock by default), seed, serializers (blind-first view in `serializers/candidate.ts`)
- `src/lib` pure logic: fit score, pay band, money, dates, tax
- `prisma` schema and migrations (SQLite)
- `e2e` Playwright specs, `qa/QA_REPORT.md` latest QA run
- `docs/prd` product requirements, `docs/BUILD_PLAN.md`

## Deployment

`vercel.json` runs `npm run build:vercel`, which migrates and seeds `prisma/beta.db` and renders sample media during the build. At runtime each serverless instance copies that database to `/tmp`, so demo data resets on cold starts and is not shared between instances. Builds run only when the branch matches `NEXT_PUBLIC_ENV` (`beta`).

Environment variables are listed in `.env.example`. The beta project needs `SESSION_SECRET` (32+ random characters) and `DEMO_LOGIN_ENABLED=true`.
