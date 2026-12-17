# Build plan: Beta MIYO Global

Source: `docs/prd/00_README.md` build order. Each step ends with `npm run lint && npm run typecheck && npm test` and a local commit.

## Step 1 · Scaffold
- [x] Next.js 16 (App Router) + TypeScript strict + Tailwind 3 (tokens in `globals.css` as CSS variables, mapped in `tailwind.config.ts`)
- [x] Fonts: Manrope (headings) and DM Sans (body), self-hosted via `@fontsource-variable` (Phase 3; replaced Source Serif 4 and IBM Plex)
- [x] `src/components/icons.ts` (only lucide import point)
- [x] ESLint, Prettier, `scripts/design-lint.ts` (DESIGN_SYSTEM §10), `npm run lint` runs all three
- [x] `.gitignore` (`.claude/`, `.env*` except example, `storage/`, `public/seed-media/`, `qa/screenshots/`, `qa/playwright-report/`, `*.db`), `.env.example` (TECH_STACK §6 names)
- Tests: design-lint self-check

## Step 2 · UI primitives and domain components
- [x] `src/components/ui/`: Button (5 variants, 3 sizes, loading, disabled+reason), Input, Textarea, Select, CurrencyInput, Chip, PayBandChip, SkillBadge, TrustBadge, StatusChip, TimerChip, Toast, Banner, Sheet/Modal, Table, Skeleton, Tabs, DemoBanner, EmptyState
- [x] `src/components/domain/`: SwipeCard, RoleCard, VideoPlayer (+ VideoScrim), Recorder, ScoreCard, ChatThread
- [x] Route `/dev/components` (only when `DEMO_TOOLS_ENABLED=true`)

## Step 3 · Data, adapters, seed
- [x] `prisma/schema.prisma`: every entity in DATA_MODEL §2 (incl. `Setting`, `MatchNote`, `CheckoutSession`, `Role.hires`, `CandidateProfile.autoReveal`)
- [x] `src/server/clock.ts` (demo clock), `events.ts` (`track()`), `audit.ts`
- [x] Adapters (mock default + env factory with fallback): ai, verification (+fixtures), payments, storage (local, signed URLs), ats, notifications
- [x] `scripts/make-sample-videos.ts` (ffmpeg-static) and full seed (`src/server/seed/*`), `npm run db:reset`, `/api/dev/reset`, `/api/dev/clock`
- Tests: mock AI determinism, verification fixtures

## Step 4 · Quick login and shells
- Routes: `/login`; API `/api/auth/quick-login|email|signup|logout|me`
- [x] jose HS256 cookie `miyo_session`, role guard in middleware/proxy, demo banner, candidate tab bar, recruiter sidebar, admin sidebar
- Tests: e2e `01-auth`

## Step 5 · Onboarding (PRD_01)
- Routes: `/onboarding`, `/onboarding/join-requested`; API `/api/onboarding`, `/api/onboarding/candidate/:step`, `/api/onboarding/company`, `/api/onboarding/company/join`, `/api/skills`
- Tests: e2e `02-candidate-onboarding`, part of `05`

## Step 6 · Candidate profile and pitch (PRD_02)
- Routes: `/c/home`, `/c/pitch`, `/c/pitch/preview`, `/c/profile`, `/c/profile/preview`, `/c/settings`, `/admin/pitches`
- API: `/api/candidate/*`, `/api/pitch/*`, `/api/media/[...key]`, `/api/admin/pitches/:id/review`
- Tests: `computeStrength`, blind serializer; e2e `03-candidate-pitch`

## Step 7 · Company profile and verification (PRD_04)
- Routes: `/r/company`, `/r/company/verify`, `/admin/verification`, `/admin/verification/[caseId]`
- API: `/api/company/verification*`, `/api/admin/verification*`, `/api/admin/companies/:id/revoke`
- Tests: `normaliseName`, `namesMatch`, trust score/tier; e2e `05`

## Step 8 · Roles and share links (PRD_05)
- Routes: `/r/roles`, `/r/roles/new`, `/r/roles/[id]`, `/r/roles/[id]/edit`, `/share/[token]`
- API: `/api/roles*`, `/api/share-links/:id`, `/api/share/:token`, `/api/role-cards/:id`, `/api/admin/roles/:id/pause`
- Tests: `payToMinor`, ref sequence; e2e `06-roles`

## Step 9 · Billing core, decks, matching (PRD_08 §6–7 core, PRD_06)
- Routes: `/r/deck/[roleId]`, `/r/shortlist`, `/r/candidates/[id]`, `/c/roles`, `/c/roles/interested`, `/c/matches` (requests)
- API: `/api/deck/*`, `/api/matches` (POST/DELETE), `/api/shortlist`, `/api/billing/unlocks`, `/api/candidate/role-deck*`, `/api/candidate/matches*`, `/api/candidate/settings`
- Tests: `fitScore`, `payBand`, `unlockBalance`, `spendUnlock`, `refundUnlock`, `recomputeReliability`; e2e `07`

## Step 10 · Assessments (PRD_03)
- Routes: `/c/assessments`, `/c/assessments/[id]/start|exam|interview|result`, `/admin/assessments`
- API: `/api/assessments*`, `/api/admin/assessments*`
- Tests: exam score, interview score, verdict; e2e `04`

## Step 11 · Matches, chat, pipeline, Select (PRD_07)
- Routes: `/r/matches`, `/r/matches/[id]`, `/c/matches/[id]`, `/r/pipeline`, `/r/select`, `/r/select/[id]`, `/admin/select`, `/admin/select/[id]`
- API: `/api/matches/*`, `/api/interviews/*`, `/api/reports`, `/api/pipeline`, `/api/select*`, `/api/admin/select*`
- Tests: hire webhook signature; e2e `08`, `09`

## Step 12 · Checkout, invoices, team, analytics, admin (PRD_08)
- Routes: `/r/billing`, `/r/billing/checkout/[sessionId]`, `/r/billing/invoices/[number]`, `/r/team`, `/r/analytics`, `/r/notifications`, `/c/notifications`, all `/admin/*`
- API: `/api/plans`, `/api/billing/*`, `/api/team*`, `/api/analytics/company`, `/api/admin/*`
- Tests: `quoteUpgrade`, `taxFor`, `nextInvoiceNumber`, money/time formatting; e2e `10`, `11`

## Step 13 · Public pages
- Routes: `/`, `/pricing`, `/legal/privacy`, `/legal/terms`, `/legal/recruitment-notice`, 404, error
- Tests: e2e `00-smoke`

## Step 14 · QA
- [x] Vitest unit suite, Playwright specs 00–12 (desktop + mobile), axe, design checks
- [x] `npm run verify` green, manual click-through of 9 journeys, `qa/QA_REPORT.md`

## Step 15 · Beta completion (11 Dec 2026)
- [x] Gap list: candidate, recruiter and billing states (see `docs/IMPLEMENTATION_CHECKLIST.md`)
- [x] Private beta gate (`BETA_ACCESS_CODE`), health endpoint, security headers, test-cards-only mock checkout
- [x] System states: session ended, suspended, offline
- [x] Tests: `e2e/13-security`, `e2e/14-route-sweep`, unit tests for the gate and payments
- [x] Docs: `docs/ROUTE_COVERAGE.md`, `docs/DEPLOYMENT.md`, `qa/SECURITY_REPORT.md`, `qa/BROWSER_VERIFICATION.md`
