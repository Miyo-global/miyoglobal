# Implementation checklist: MIYO beta completion

Date: 11 Dec 2026. Scope: the gap list and the master brief for https://beta.miyoglobal.com.
Source of truth for rules: `docs/prd` (v1.0, 10 Dec 2026). Every external service is a mock.

Legend: ✅ done and tested · 🟡 done, manual check only · ⏳ needs an action outside the repo

## Candidate

| Item | Status | Where | Test |
| --- | --- | --- | --- |
| New home without a pitch | ✅ | `c/home` get-started card | e2e 03 |
| Profile editing forms | ✅ | `c/profile` (blocks, skills, experience, certificates) | e2e 03, 04 |
| Pitch approved, awaiting publication | ✅ | `c/pitch` banner + Publish | e2e 03 |
| Pitch rejected, recording restricted (cooldown) | ✅ | `c/pitch` banner | 🟡 |
| Pitch quality-check failure | ✅ | `c/pitch/preview` failed-checks banner, Submit disabled | 🟡 |
| Skill exam rules | ✅ | consent screen: 10 MCQ + 1 task, 20 min, pass 70, 30-day retake, 365-day validity | e2e 04 |
| Short-task editor | ✅ | Tab indent, Esc+Tab leaves, 10 s autosave | e2e 04 |
| Interview think / answer stages | ✅ | stage list, think countdown, progress | e2e 04 |
| Human-review dialog | ✅ | result page, `/api/assessments/:id/human-review` | e2e 04 |
| Match acceptance and identity-reveal confirmation | ✅ | accept sheet lists shared vs private | e2e 07 |
| Decline reasons | ✅ | reasons + Other detail + report option | e2e 07 |
| Interview slot selection | ✅ | `/api/interviews/:id/pick` | e2e 08 |
| Withdraw from match | ✅ | match workspace | e2e 08 |
| Report / block company | ✅ | decline dialog, `/api/reports`, `/api/candidate/blocks` | e2e 08 (report), 🟡 (block) |
| Notification preferences | ✅ | `c/settings`, `r/notifications`, `/api/notifications/preferences` | unit |
| Account deletion confirmation | ✅ | `c/settings` | 🟡 |

## Recruiter

| Item | Status | Where | Test |
| --- | --- | --- | --- |
| Four-section role form | ✅ | section nav + publish checklist | e2e 06 |
| Separate edit-role screen | ✅ | `r/roles/[id]/edit` with live/paused banners | e2e 06 |
| Publishing restrictions and plan limits | ✅ | checklist + `OPEN_ROLE_LIMIT` | e2e 06 |
| Pause / resume / close dialogs | ✅ | RoleActions sheets | e2e 06 |
| Deck filters | ✅ | DeckClient filters | e2e 07 |
| Shortlist removal and undo | ✅ | 10 s undo toast | 🟡 |
| Share link create / revoke | ✅ | ShareLinkButton, confirm revoke | e2e 13 |
| Instant match confirmation | ✅ | deck request dialog | e2e 07 |
| Zero-unlock purchase | ✅ | paywall → checkout | e2e 07 |
| Request expiry and refund | ✅ | 48 h expiry, refund to same bucket | e2e 07, unit |
| Verification manual-review states | ✅ | `r/company/verify` | e2e 05 |
| Verification document upload | ✅ | PDF/JPG/PNG ≤ 5 MB | e2e 05 |
| Requester and recruiter deadline states | ✅ | Sent requests tab with deadlines | 🟡 |
| Interview proposal with 3 slots | ✅ | match workspace | e2e 08 |
| Post-interview feedback and private ratings | ✅ | `/api/interviews/:id/outcome`, private notes | 🟡 |
| Accessible pipeline moves | ✅ | Move menu as the alternative to drag | e2e 08 |
| Mark hired with start date | ✅ | hire dialog | e2e 08 |
| ATS webhook status | ✅ | `ats-status` block on hired matches | e2e 08 |

## Billing

| Item | Status | Where | Test |
| --- | --- | --- | --- |
| Usage dashboard (plan / purchased unlocks, reset date, roles, seats) | ✅ | `r/billing` meters | e2e 10 |
| Change plan, prorated upgrade | ✅ | quote + checkout | e2e 10 |
| Schedule / cancel downgrade | ✅ | CancelDowngrade | e2e 10 |
| Unlock quantity 1 / 5 / 10 / 25 | ✅ | radio cards | e2e 10 |
| UPI state, bank transfer instructions, pending, success / failure | ✅ | mock checkout | e2e 10 |
| Billing address and tax details | ✅ | `/api/billing/details` | e2e 10 |
| Printable invoice with credit notes | ✅ | `r/billing/invoices/[number]` | e2e 10 |
| Team invites and seats | ✅ | `r/team` | e2e 10 |
| Locked analytics preview for Free Trial | ✅ | `r/analytics` | e2e 10 |

## Master brief

| Item | Status | Notes |
| --- | --- | --- |
| Beta only, no production change | ✅ | Only the `beta` branch is pushed. Vercel `ignoreCommand` builds only when branch = `NEXT_PUBLIC_ENV` |
| Mock payments only | ✅ | `PAYMENTS_PROVIDER` mock only; test cards only; last 4 digits kept; "Test checkout. No real payment is taken." |
| Mock AI / verification labelled as simulated | ✅ | Demo banner and copy; no claim of real registry or model |
| Private testing boundary | ⏳ | `BETA_ACCESS_CODE` gate implemented and tested; needs the variable set on the Vercel `miyoglobal-beta` project |
| Demo login controlled by env | ✅ | `DEMO_LOGIN_ENABLED`, `DEMO_TOOLS_ENABLED` (tools off on hosted beta) |
| Beta database isolated | ✅ | Runtime uses the bundled SQLite `beta.db` copied to `/tmp`; never the Neon `DATABASE_URL` |
| Blind-first serializer | ✅ | `src/server/serializers/candidate.ts` + `assertBlind`; e2e 03, 13 |
| System states | ✅ | 404, 500, session ended, suspended, offline, access denied (403 API / role redirect), expired links (410) |
| Security tests | ✅ | `e2e/13-security.spec.ts`, `qa/SECURITY_REPORT.md` |
| Route coverage | ✅ | `docs/ROUTE_COVERAGE.md`, `e2e/14-route-sweep.spec.ts` |
| Lighthouse | ✅ | `qa/BROWSER_VERIFICATION.md` |
| Single final push to `beta` | ⏳ | after all checks |
