# QA_BROWSER_VERIFICATION.md: End-to-end test plan (Playwright + manual click-through)

Version 1.0 · 10 Dec 2026

The build is **not done** until `npm run verify` passes, every spec below is green on both projects (desktop and mobile), the manual click-through is complete, and `qa/QA_REPORT.md` is written. Fix the app, not the test, unless the test contradicts a PRD; if so, say which in the report.

---

## 1. Setup

### 1.1 `playwright.config.ts`

```ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,          // specs share one SQLite DB; each spec file resets it
  workers: 1,
  retries: 0,                    // flaky tests must be fixed, not retried
  timeout: 60_000,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'qa/playwright-report' }]],
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    timezoneId: 'Asia/Kolkata',
    locale: 'en-IN',
    permissions: ['camera', 'microphone'],
    launchOptions: {
      args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
    },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run build && npm run start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    env: { DEMO_LOGIN_ENABLED: 'true', DEMO_TOOLS_ENABLED: 'true', AI_PROVIDER: 'mock',
           VERIFICATION_PROVIDER: 'mock', PAYMENTS_PROVIDER: 'mock', STORAGE_PROVIDER: 'local',
           ATS_WEBHOOK_MODE: 'mock' },
  },
})
```

### 1.2 Fixtures (`e2e/fixtures.ts`)

- `resetDb()`: `POST /api/dev/reset` (re-seeds; must finish in < 10 s on SQLite). Called in `test.beforeAll` of **every** spec file so specs are independent.
- `loginAs(page, seedKey)`: opens `/login`, clicks `[data-testid="quick-login-<seedKey>"]`, waits for the redirect. For users without a card (e.g. `rec-arjun`) uses the email field.
- `advanceClock(request, hours)`: `POST /api/dev/clock { addHours }`.
- `shot(page, role, name)`: `page.screenshot({ path: \`qa/screenshots/${project}/${role}/${name}.png\`, fullPage: true })`. Names are numbered in journey order, e.g. `03-deck-first-card`.
- `expectNoA11yViolations(page)`: runs `@axe-core/playwright` and fails on `serious` or `critical`.
- `captureApi(page, pattern)`: collects JSON responses matching a URL pattern for privacy assertions.
- A global `page.on('console')` listener fails the test on any `console.error` and on uncaught page errors. A `page.on('response')` listener fails on any 5xx.

### 1.3 Selectors

Use roles and accessible names first (`getByRole('button', { name: 'Request match' })`). Add `data-testid` only where text is dynamic: `quick-login-*`, `swipe-card`, `fit-score`, `pay-band-chip`, `unlocks-remaining`, `timer-chip`, `score-card`, `match-row-*`, `stage-column-*`.

---

## 2. Spec files and what they must prove

Each bullet is at least one `test()`. Every journey test takes the screenshots listed. Run each on both projects unless marked `desktop only`.

### `e2e/00-smoke.spec.ts`
- `/`, `/pricing`, `/login` load with status 200, no console errors, `X-Robots-Tag: noindex, nofollow` header present.
- Fonts: computed `font-family` of `h1` contains `Source Serif 4`; body contains `IBM Plex Sans`; a fit score contains `IBM Plex Mono`.
- Brand: the primary button background computes to `rgb(11, 25, 47)`; the accent button to `rgb(224, 180, 88)`.
- Screens: `01-landing`, `02-pricing-inr`, `03-pricing-aed`, `04-login`.

### `e2e/01-auth.spec.ts`
- Every quick-login card in SEED_DATA §2 signs in and lands on the right page: onboarding for `cand-sameer` and `rec-fatima`, home for others, `/admin` for admins.
- Demo banner shows the right name and role.
- Role guard: candidate visiting `/r/home` → redirected to `/c/home`; logged-out visit to `/c/home` → `/login?next=/c/home`.
- Unknown email → create candidate account → onboarding. Company signup with `x@gmail.com` → exact refusal message.
- Logout clears the session.
- Screens: `01-login-cards`, `02-unknown-email`.

### `e2e/02-candidate-onboarding.spec.ts` (PRD_01)
- Sameer completes 3 steps; validation errors on empty fields; refresh keeps data; lands on `/c/pitch` with the toast.
- Screens: `01-step1`, `02-step1-errors`, `03-step2-skills`, `04-step3-pay`, `05-landed-pitch`.

### `e2e/03-candidate-pitch.spec.ts` (PRD_02)
- Sameer (after onboarding via API helper) records 3 prompts with the fake camera, previews, sees transcript and pull quote, submits → `IN_REVIEW` message on home.
- Upload of a 75 s generated file is refused with the exact message (generate with ffmpeg-static in the test's `beforeAll`).
- Admin (Divya) requests changes with a note → candidate sees note → re-records → admin approves → candidate publishes → visibility `PUBLISHED`.
- Pause and resume change visibility and deck presence (check via `GET /api/deck/:roleId` as a recruiter whose role fits).
- Privacy: `captureApi` on recruiter deck and `/api/candidate/:id/blind` responses: none contain `lastName`, `email`, `phone`, `linkedinUrl`, `resumeKey`, or any `Experience.org` string of that candidate.
- Screens: `01-home-empty`, `02-recorder-ready`, `03-recording`, `04-preview`, `05-submitted`, `06-changes-requested`, `07-published`, `08-profile`, `09-preview-as-company`.

### `e2e/04-assessments.spec.ts` (PRD_03)
- Karthik: Node.js retake locked with date text.
- Sameer (React skill): consent required; exam with 11 items; answer all; submit; score card visible; if ≥ 70 the React badge appears on profile and in blind JSON.
- Auto-submit: start an exam with `?testLimitSec=20`, wait, confirm auto-submitted message.
- Integrity: switch tabs 3 times (open and close a second page / dispatch `visibilitychange`) → `FLAGGED`, publish disabled.
- AI interview with fake camera: 5 questions, the 3rd quotes a term from answer 2; score card with 4 rubric rows.
- Human review request → Divya adjusts score with a note → candidate notified with old and new.
- No network response anywhere in this spec contains `correctIndex`.
- Zoya's unpublished React 64 is absent from her card and blind JSON.
- Screens: `01-list`, `02-consent`, `03-exam-question`, `04-short-task`, `05-exam-result`, `06-interview-question`, `07-interview-scorecard`, `08-pending-review`.

### `e2e/05-company-onboarding-verification.spec.ts` (PRD_01, PRD_04)
- Fatima creates Dunecrest (UAE free zone): FREE plan, AED, 5 unlocks.
- Verification with `RAKDAO-0072291`: checks animate, score 45, AUTO_PASSED, Verified badge.
- New test company with GSTIN `27AAACX0000X1Z5` → `GSTIN_CANCELLED` → manual review banner.
- 14-char GSTIN → exact format message.
- Domain-taken banner for a new `@northbridgesystems.example` signup.
- Rahul: manual review banner names the name mismatch; publish MG-0109 disabled. Divya approves as Verified (desktop only) → Rahul publishes MG-0109.
- Request-info path with PDF upload returns the case to the queue.
- Screens: `01-company-setup`, `02-verify-intro`, `03-form-uae`, `04-form-india`, `05-checks-running`, `06-checks-passed`, `07-manual-review`, `08-admin-queue`, `09-admin-case`.

### `e2e/06-roles.spec.ts` (PRD_05)
- Kavya 4th open role blocked (Growth 3). Sneha publishing MG-0105 blocked (FREE 1).
- Omar creates and publishes a role → ref `MG-0110`; appears in the right candidate's `Roles for you`.
- Pay max > 2× min validation; "rockstar" warning shown, not blocking.
- Close MG-0104 → M2 withdrawn, Kesari refund row, Ananya notified.
- Share link from MG-0101 opens in a new logged-out context with blind data; `advanceClock(8*24)` → expired page.
- Screens: `01-roles-list`, `02-new-role-form`, `03-preview-panel`, `04-role-detail`, `05-share-page`, `06-share-expired`.

### `e2e/07-deck-matching.spec.ts` (PRD_06)
- Kavya MG-0101 deck order and exclusions per PRD_06 §14; Arnav appears only with Out-of-Band enabled; chips correct.
- Keyboard shortcuts and undo (desktop only); drag gestures (mobile: `page.mouse` / touch drag beyond 120 px).
- Instant match: Kavya requests Harini → ACTIVE, lands in chat.
- Paywall: Sneha requests Zoya (last unlock) → `unlocks-remaining` = 0 → request Harini → paywall → buy 1 unlock (card 4242) → returns to Harini with confirm open → request sent → API balance 0.
- Double-click `Send request` creates one match (assert via API count).
- Ananya accepts M2 → Sneha sees full name and email; before acceptance only `Ananya R.`.
- Decline with reason (Rohan-style) records reason, no refund.
- `advanceClock(49)`: a fresh pending request expires and refunds; M3 expires `COMPANY_NO_REPLY`.
- Candidate `Roles for you`: no roles from Halvorsen (unverified), Interested and Not for me work, empty state text.
- Unverified company (fresh Fatima company before verification, draft role) sees preview banner and disabled request.
- Screens: `01-deck-desktop`, `02-deck-mobile`, `03-card-chips`, `04-confirm-sheet`, `05-paywall`, `06-end-of-deck`, `07-candidate-request`, `08-candidate-accepted`, `09-roles-for-you`.

### `e2e/08-chat-pipeline.spec.ts` (PRD_07)
- M3 timer banner in warning; first message clears it and sets stage Chatting.
- Messages appear on the other side within 5 s (two browser contexts: Sneha and Karthik).
- Video question as Omar to Aisha, answered by Aisha (fake camera), plays for Omar. FREE lock for Sneha.
- Interview proposal Kavya → Priya, pick slot, `.ics` download (assert download event), system messages in IST.
- Pipeline board drag (desktop) and `Move to` menu (mobile).
- Mark M6 hired → HIRED, MG-0106 FILLED, `/admin/webhooks` row with 64-hex signature and `MG-0106`.
- Withdraw makes thread read-only. Report from chat appears in `/admin/reports`.
- Screens: `01-match-list`, `02-thread-timer`, `03-thread-interview`, `04-video-question`, `05-pipeline-board`, `06-pipeline-list`, `07-hired`.

### `e2e/09-select.spec.ts` (PRD_07)
- Omar S1: four ranked cards with notes; Interview on Faisal → ACTIVE SELECT match, unlock count unchanged; Pass on Ravi requires reason.
- Kavya requests Select for MG-0103, pays with UPI `success@miyo` → SUBMITTED, due +7 days. MG-0102 returns `SELECT_ALREADY_ACTIVE`.
- Divya builds S2 shortlist: publishing with 2 entries fails; with 3 complete entries succeeds; Kavya notified.
- Screens: `01-select-form`, `02-select-tracker`, `03-select-shortlist`, `04-admin-select-editor`.

### `e2e/10-billing.spec.ts` (PRD_08)
- Sneha upgrades to Growth (card 4242): +45 grant, limits change, invoice renders (INR, IGST for `29` GSTIN).
- Card 0002 declined message; UPI success and failure; checkout expiry after `advanceClock(1)`.
- Omar buys 5 unlocks by bank transfer → PENDING → Yusuf marks paid → +5 and `MIYO-AE-` invoice.
- Kavya schedules downgrade → `advanceClock(31*24)` → Free, 2 newest roles paused, notification.
- Recruiter analytics locked on FREE, unlocked on Growth.
- Screens: `01-billing-free`, `02-billing-growth`, `03-checkout-card`, `04-checkout-upi-wait`, `05-checkout-declined`, `06-checkout-bank`, `07-invoice-inr`, `08-invoice-aed`, `09-team`, `10-analytics`.

### `e2e/11-admin.spec.ts` (PRD_08) desktop only
- Every admin page loads with data and no errors: home, analytics (7 charts, synthetic note, CSV download), pitches, verification, assessments, select, reports, certificates, users, companies, roles, payments, webhooks, plans, audit, settings.
- Suspend a candidate → cannot log in, exact message → reactivate.
- Ledger adjust requires a note and appears in audit log.
- Demo clock controls update the displayed demo time.
- Screens: one per admin page, `01-home` … `17-settings`.

### `e2e/12-a11y-and-design.spec.ts`
- axe on: login, candidate home, recorder, profile, assessments, deck, matches thread, roles list, new role, billing, checkout, admin home, admin verification. Zero serious/critical violations.
- Keyboard-only run of the deck and the request confirm sheet (desktop).
- `prefers-reduced-motion: reduce` emulation: swipe card has no rotation transform during drag.
- No element on any visited page has a computed `background-image` containing `linear-gradient` except the video scrim; no text matches the banned word list (DESIGN_SYSTEM §8.2) in `document.body.innerText` (allow "unlock" alone and "My journey").
- No emoji in `document.body.innerText` on any visited page (`/\p{Extended_Pictographic}/u`).
- Component gallery `/dev/components` screenshot: `qa/screenshots/desktop/system/components.png`.

### Unit tests (Vitest, `src/**/*.test.ts`)
`fitScore`, `payBand`, `unlockBalance`, `spendUnlock`, `refundUnlock`, `recomputeReliability`, `normaliseName`/`namesMatch`, trust score and tier, `computeStrength`, mock AI determinism, `quoteUpgrade`, `taxFor`, `nextInvoiceNumber`, money formatting (`₹1,25,000`, `₹28 LPA`, `AED 1,941.45`), time formatting (`14:20 IST`, `13:50 GST`).

---

## 3. Manual click-through (after Playwright is green)

Run the app with `npm run dev`, use a real browser (Claude's browser tool if available, otherwise Playwright in headed mode driven step by step), and walk each journey **as a person would**, looking for things automated tests don't catch: awkward copy, misaligned elements, wrong colours, slow pages, confusing empty states. For each journey note issues, fix them, and re-run the affected specs.

| # | Journey | Sign in as | Steps |
|---|---|---|---|
| 1 | New candidate to published | Sameer | Onboard → record pitch → submit → (Divya approves) → publish → take React exam → publish score |
| 2 | Candidate with a request | Ananya | Home action card → open Kesari request → read role card → accept → chat → check interview with Northbridge |
| 3 | UAE candidate at offer | Mohammed | Matches → Al Noor thread → read offer → times in GST |
| 4 | New UAE company | Fatima | Onboard → verify (RAK DAO) → post a role → open deck → request a match |
| 5 | Busy recruiter | Kavya | Home → MG-0101 deck → swipe 5 cards → instant match with Harini → pipeline → Select for MG-0103 → billing |
| 6 | Free company at the limit | Sneha | Deck → last unlock → paywall → buy → request → upgrade to Growth → invoice |
| 7 | Company in review | Rahul | Banner → try to publish → (Divya approves) → publish |
| 8 | Hiring manager | Arjun (email login) | M1 thread → mark interview done → move to Offer |
| 9 | MIYO desk day | Divya then Yusuf | Admin home → clear each queue → S2 shortlist → mark bank transfer paid → analytics → demo clock +49 h → see expiries |

Check on each page: 375 px and 1280 px widths, keyboard focus visible, no layout shift on load, no text below 14 px, numbers in mono, times show IST/GST, only one gold element per screen.

---

## 4. Report (`qa/QA_REPORT.md`)

Claude writes this file at the end, in this structure:

```
# QA report: Beta MIYO Global
Date and time (IST):
Commit:
## Summary
- Verdict: PASS / FAIL
- Specs: N passed / N failed / N skipped (desktop), same for mobile
- Unit tests: N passed
- axe: serious 0, critical 0
## What was built
(one line per PRD, with anything deliberately simplified)
## Test results by spec
| Spec | Desktop | Mobile | Notes |
## Manual click-through
| Journey | Result | Issues found | Fixed |
## Screenshots
(path list, grouped by role)
## Deviations from the PRDs
(each with the reason)
## Known issues and TBDs
```
