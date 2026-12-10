# TECH_STACK.md: Beta MIYO Global

Version 1.0 · 10 Dec 2026

The app must run end to end on a laptop with **no external accounts and no API keys**. Every outside service sits behind an adapter with a `mock` implementation that is the default.

## 1. Stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js (latest stable, App Router)**, React Server Components | One app for candidate (`/c`), recruiter (`/r`), admin (`/admin`) and public pages |
| Language | **TypeScript**, `strict: true`, no `any` in app code | |
| Styling | **Tailwind CSS** with design tokens from `DESIGN_SYSTEM.md` as CSS variables | No component library that ships its own look. Headless primitives are fine: Radix UI (dialog, dropdown, tabs, tooltip, popover) |
| Fonts | `next/font/google`: Source Serif 4, IBM Plex Sans, IBM Plex Mono | See DESIGN_SYSTEM §3 |
| Icons | `lucide-react`, re-exported from `src/components/icons.ts` only | Banned list in DESIGN_SYSTEM §6 |
| ORM | **Prisma** | |
| Database | **SQLite** by default (`file:./dev.db`), **Postgres** supported by switching `provider` and `DATABASE_URL` | Store enums as `String` columns typed with TS unions and validated with Zod (SQLite has no native enums). Use Prisma `Json` columns; if the installed Prisma version does not support `Json` on SQLite, use `String` and a typed `parseJson` helper |
| Validation | **Zod** on every route handler input and every form | Share schemas between client and server in `src/lib/schemas/` |
| Forms | `react-hook-form` + Zod resolver | |
| Session | Signed, httpOnly cookie (`jose`, HS256) holding `userId` and `role` | See `AUTH_QUICK_LOGIN.md` |
| Charts | **Recharts**, styled with tokens | Admin analytics, recruiter role funnel, candidate skills radar |
| Swipe gestures | `@use-gesture/react` + CSS transforms (or Framer Motion if preferred) | Must respect `prefers-reduced-motion` |
| Video capture | Browser `MediaRecorder` + `getUserMedia` | WebM in Chrome; accept MP4 uploads too |
| Sample videos | `ffmpeg-static` in `scripts/make-sample-videos.ts` | Generates seed pitch clips; see SEED_DATA §6 |
| Dates | `date-fns` + `date-fns-tz` | Display in IST (`Asia/Kolkata`) or GST (`Asia/Dubai`) based on the viewer's country |
| Unit tests | **Vitest** | Pure logic: ranking, pay band, trust score, unlock ledger, pricing, tax |
| E2E tests | **Playwright** + `@axe-core/playwright` | See `QA_BROWSER_VERIFICATION.md` |
| Lint | ESLint (next config), Prettier, `scripts/design-lint.ts` | `npm run lint` runs all three |

## 2. Project layout

```
/
├─ prisma/
│  ├─ schema.prisma
│  └─ seed.ts                 # calls src/server/seed/*
├─ public/
│  └─ seed-media/             # generated sample videos + posters (gitignored, rebuilt by script)
├─ scripts/
│  ├─ make-sample-videos.ts
│  └─ design-lint.ts
├─ src/
│  ├─ app/
│  │  ├─ (public)/            # /, /pricing, /login, /share/[token], legal
│  │  ├─ onboarding/
│  │  ├─ c/                   # candidate app
│  │  ├─ r/                   # recruiter (company) app
│  │  ├─ admin/
│  │  ├─ dev/components/      # component gallery, dev only
│  │  └─ api/                 # route handlers, REST
│  ├─ components/
│  │  ├─ ui/                  # design-system primitives
│  │  ├─ icons.ts
│  │  └─ domain/              # SwipeCard, RoleCard, ScoreCard, VideoPlayer, Recorder, ChatThread...
│  ├─ server/
│  │  ├─ db.ts
│  │  ├─ auth/                # session, guards
│  │  ├─ services/            # business logic, one file per domain (matching.ts, billing.ts ...)
│  │  ├─ adapters/            # ai/, verification/, payments/, storage/, ats/
│  │  ├─ clock.ts             # demo clock (see §5)
│  │  └─ events.ts            # track() analytics helper
│  └─ lib/                    # shared types, schemas, formatters (money, dates, pay band)
├─ e2e/                       # Playwright specs
├─ qa/
│  ├─ screenshots/            # written by Playwright, gitignored
│  └─ QA_REPORT.md            # written by Claude at the end
└─ .env.example
```

## 3. API conventions

- REST route handlers under `/api/...`. Server components may call services directly for reads; **all writes go through route handlers or server actions that call the same service functions**, so Playwright and unit tests hit one code path.
- Success: `200 { "data": ... }` or `201` on create. Errors: `{ "error": { "code": "UNLOCKS_EXHAUSTED", "message": "You've used all 5 free unlocks for December." } }` with 400, 401, 403, 404, 409 or 422. Codes are `UPPER_SNAKE` and listed in `src/lib/errors.ts`.
- Every handler: parse with Zod → check session and role → call service → `track()` the analytics event → return.
- Lists are paginated with `?cursor=` and `?limit=` (default 25, max 100).
- All money is stored as **integer minor units** (paise, fils) with a currency code. Never floats.
- All timestamps are stored in UTC; formatting to IST or GST happens at display.

## 4. Adapters (mock by default)

Each adapter is an interface in `src/server/adapters/<name>/index.ts`, a `mock.ts`, and optional real implementations. A factory reads the env var and returns the implementation. If a real provider is selected but its key is missing, the app logs a warning once and falls back to mock; it never crashes.

| Adapter | Interface (main methods) | Mock behaviour | Selector env var |
|---|---|---|---|
| **AI** | `generateInterviewQuestions(role, profile)`, `generateFollowUp(question, answerTranscript)`, `scoreInterview(items, rubric)`, `scoreShortTask(task, answer)`, `transcribe(videoKey)`, `summarisePitch(transcript)` | Deterministic. Questions from a seeded bank keyed by role family. Scores computed from answer length, keyword coverage against the rubric and a hash of the assessment id, so the same input always gives the same score. Transcribe returns the seeded transcript or a fixed placeholder line for new recordings: "Transcript generated in demo mode. Real transcription runs when an AI provider is configured." | `AI_PROVIDER` = `mock` \| `openai` \| `anthropic` |
| **Verification** | `checkGstin`, `checkMca`, `checkPan`, `checkDpiit`, `checkUdyam`, `checkTradeLicence`, `checkDuns`, `checkDomain`, `checkLinkedIn` | Looks up a fixture registry in `src/server/adapters/verification/fixtures.ts` (SEED_DATA §5). Format-valid but unknown numbers return `NOT_FOUND`. Adds 600 ms latency so loading states show | `VERIFICATION_PROVIDER` = `mock` \| `kyb` |
| **Payments** | `createCheckout(amount, currency, purpose)`, `confirm(sessionId, method, details)`, `refund(paymentId)` | Hosted-style checkout page inside the app at `/r/billing/checkout/[sessionId]`. Test card `4242 4242 4242 4242` succeeds; `4000 0000 0000 0002` is declined; UPI `success@miyo` succeeds and `failure@miyo` fails; bank transfer creates a `PENDING` payment an admin can mark paid | `PAYMENTS_PROVIDER` = `mock` \| `razorpay` \| `stripe` |
| **Storage** | `putObject(key, blob, contentType)`, `getSignedUrl(key, ttl)`, `delete(key)` | Writes to `./storage/` on disk; serves through `/api/media/[...key]` which checks the session and the viewer's right to see that file | `STORAGE_PROVIDER` = `local` \| `r2` \| `s3` |
| **ATS** | `sendHire(payload)` | Builds the payload, signs it with HMAC-SHA256 over `timestamp + "." + body`, stores it in `OutboundWebhook` with status `MOCK_SENT`. Does not make a network call | `ATS_WEBHOOK_MODE` = `mock` \| `live` |
| **Notifications** | `notify(userId, kind, payload)` | In-app `Notification` rows only. Email and WhatsApp are logged to the console in dev | `NOTIFY_CHANNELS` = `inapp` \| `inapp,email` |

## 5. Demo clock

48-hour timers, monthly unlock grants, exam cool-offs and Select deadlines all read time from `src/server/clock.ts`:

```ts
export async function now(): Promise<Date> {
  const offsetHours = Number(await getSetting('demo_clock_offset_hours') ?? 0)
  return addHours(new Date(), offsetHours)
}
```

Admins can move the clock forward in `/admin/settings` (+1 h, +12 h, +49 h, +31 days, Reset). Expiry is evaluated **lazily** on every read that touches a timed record (`expireDueRecords()` runs at the top of the relevant services) plus on each page load of matches, deck and billing. No background worker is needed. Playwright uses `POST /api/dev/clock` (only when `DEMO_TOOLS_ENABLED=true`).

## 6. Environment variables (names only)

`.env.example` must list exactly these, with empty or placeholder values and a one-line comment each. Never commit a real `.env`.

| Name | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Prisma connection string. SQLite file by default |
| `SESSION_SECRET` | yes | Signs the session cookie (32+ random chars). Generated by `npm run setup` into `.env.local` if missing |
| `NEXT_PUBLIC_SITE_URL` | yes | Base URL, used in share links |
| `NEXT_PUBLIC_ENV` | yes | `local`, `beta` or `production` |
| `DEMO_LOGIN_ENABLED` | yes | `true` shows quick-login cards. Must be `true` for the beta |
| `DEMO_TOOLS_ENABLED` | no | Enables `/api/dev/*` and `/dev/components`. Never `true` in production |
| `AI_PROVIDER` | no | `mock` default |
| `OPENAI_API_KEY` | no | Only if `AI_PROVIDER=openai` |
| `ANTHROPIC_API_KEY` | no | Only if `AI_PROVIDER=anthropic` |
| `VERIFICATION_PROVIDER` | no | `mock` default |
| `KYB_API_KEY` | no | Only if `VERIFICATION_PROVIDER=kyb` (vendor TBD (to confirm)) |
| `PAYMENTS_PROVIDER` | no | `mock` default |
| `RAZORPAY_KEY_ID` | no | INR payments, if enabled |
| `RAZORPAY_KEY_SECRET` | no | INR payments, if enabled |
| `STRIPE_SECRET_KEY` | no | AED or USD payments, if enabled |
| `STORAGE_PROVIDER` | no | `local` default |
| `S3_BUCKET` | no | If `r2` or `s3` |
| `S3_ENDPOINT` | no | If `r2` |
| `S3_ACCESS_KEY_ID` | no | If `r2` or `s3` |
| `S3_SECRET_ACCESS_KEY` | no | If `r2` or `s3` |
| `ATS_WEBHOOK_MODE` | no | `mock` default |
| `ATS_WEBHOOK_URL` | no | MIYO ATS endpoint, live mode only |
| `ATS_WEBHOOK_SECRET` | no | HMAC key. Mock mode uses a fixed dev key from code if unset |
| `NOTIFY_CHANNELS` | no | `inapp` default |

## 7. Scripts (package.json)

| Script | Does |
|---|---|
| `npm run setup` | Install, create `.env.local` from `.env.example` with a random `SESSION_SECRET`, `prisma migrate dev`, generate sample videos, seed |
| `npm run dev` | Next dev server on port 3000 |
| `npm run db:reset` | Drop, migrate, seed (idempotent, used by Playwright global setup) |
| `npm run seed` | Seed only |
| `npm run media` | Regenerate sample videos and posters |
| `npm run lint` | ESLint + Prettier check + design lint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest |
| `npm run e2e` | Playwright, all projects, writes screenshots to `qa/screenshots/` |
| `npm run verify` | `lint && typecheck && test && build && e2e`. Must pass before the final report |

## 8. Security basics (even in a demo)

- Every `/api` handler checks the role and ownership: a recruiter can only read candidates through a deck, a match, a share link or a Select shortlist for their company; a candidate can only read their own data and the companies that requested them.
- Before a match is accepted, API responses for candidates **must not contain** last name, email, phone, LinkedIn URL, resume key or employer names from experience entries (employers show as `A product company in Hyderabad` style descriptors set by the candidate, or `Employer hidden until match`). QA asserts this on the raw JSON.
- Media URLs are signed and short-lived (10 minutes) even in local mode.
- `X-Robots-Tag: noindex, nofollow` on every response; `robots.txt` disallows all.
- Rate limit quick login and chat send in memory (10 per minute per IP) to keep the demo usable.
- `.gitignore` includes `.env*` (except `.env.example`), `storage/`, `public/seed-media/`, `qa/screenshots/`, `*.db`, `.claude/`.
