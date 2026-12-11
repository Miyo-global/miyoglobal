# QA report: Beta MIYO Global

Date and time (IST): 11 Dec 2026, 12:50 IST
Branch: `beta` (release push of the beta completion work)

## Summary

- Verdict: PASS
- Playwright on the production build (`next build && next start`): 132 passed, 0 failed, 8 skipped (desktop-only tests on the mobile project), 140 total across 15 spec files. Specs touched by the last overflow fix (00, 06, 12) were rerun afterwards: 19 passed, 1 skipped.
- Unit tests (Vitest): 43 passed
- Lint (ESLint, Prettier, design-lint): no errors; design-lint 369 files clean
- Typecheck: clean. Production build: passes.
- axe: serious 0, critical 0. Lighthouse accessibility 100 on 14 pages (`qa/BROWSER_VERIFICATION.md`).
- Security: `qa/SECURITY_REPORT.md` (6 findings, all fixed or gated).

## Beta completion (11 Dec 2026)

- Gap list and master brief: see `docs/IMPLEMENTATION_CHECKLIST.md`.
- New specs: `13-security` (auth, cross-company access, blind data, share links, unlock races, media signatures, headers, session-ended, suspended and offline states) and `14-route-sweep` (pages no journey opens directly, 404).
- Fixed during this run: a video blob URL race in the recorder, a hydration race in the Select e2e, three horizontal overflows at 320 and 768 px.

## What was built

- PRD_01 Onboarding and auth: quick login cards, email login, signup, role choice, candidate 3-step onboarding, company setup, join-by-domain (auto-join without a seat).
- PRD_02 Candidate pitch: consented recorder with three prompts, pause/resume, retake, mock transcript and captions, desk review, publish, pause and resume visibility.
- PRD_03 Assessments: timed exams with integrity flags, retake lock, AI interview with follow-ups and scorecard, publish score toggle.
- PRD_04 Company verification: mock KYB fixtures, checks running/passed/manual review, info requests, desk approval.
- PRD_05 Roles: role form (India and UAE pay), plan limits, publish/pause/close, preview panel, share links with expiry.
- PRD_06 Deck and matching: blind-first deck with fit score, pay-band chips, filters, keyboard shortcuts, undo, touch swipe, unlock ledger, paywall, instant matches, 48 h expiry with refund, Roles for you.
- PRD_07 Chat and pipeline: live thread, reply timers, video questions and answers, interview proposals with .ics, stages by drag and menu, hire with signed ATS webhook, withdraw, reports.
- PRD_08 Select, billing and admin: Select requests and desk shortlist editor, mock checkout (card, UPI, bank transfer), GST/VAT invoices, upgrades and scheduled downgrades, analytics, full admin console with audit log and demo clock.
- Counts: 68 pages, 136 API route handlers, 38 Prisma models.

## Test results by spec

| Spec | Desktop | Mobile | Notes |
| --- | --- | --- | --- |
| 00-smoke | 1 passed | 1 passed | |
| 01-auth | 4 passed | 4 passed | |
| 02-candidate-onboarding | 1 passed | 1 passed | |
| 03-candidate-pitch | 2 passed | 2 passed | Synthetic microphone shim (see deviations) |
| 04-assessments | 3 passed | 3 passed | |
| 05-company-onboarding-verification | 5 passed | 3 passed, 2 skipped | Desk steps desktop only |
| 06-roles | 4 passed | 4 passed | |
| 07-deck-matching | 11 passed | 11 passed | Mobile swipe uses pointer events |
| 08-chat-pipeline | 6 passed | 6 passed | |
| 09-select | 3 passed | 2 passed, 1 skipped | Desk editor desktop only |
| 10-billing | 4 passed | 4 passed | |
| 11-admin | 4 passed | 4 skipped | Admin console desktop only per QA doc |
| 12-a11y-and-design | 5 passed | 4 passed, 1 skipped | Keyboard run desktop only |
| 13-security | 13 passed | 13 passed | |
| 14-route-sweep | 4 passed | 4 passed | |

## Manual click-through

Scripted walk with Playwright at 375 px and 1280 px for each journey (page loads, console errors, horizontal overflow, text under 12 px, load time), then visual review of the screenshots.

| Journey | Result | Issues found | Fixed |
| --- | --- | --- | --- |
| 1 New candidate to published (Sameer) | Pass | None | |
| 2 Candidate with a request (Ananya) | Pass | Notification badge used 11 px text | Yes, uses the label token |
| 3 UAE candidate at offer (Mohammed) | Pass | None; times show GST | |
| 4 New UAE company (Fatima) | Pass | None | |
| 5 Busy recruiter (Kavya) | Pass | Viewer watermark overlapped captions on the deck video; pipeline board widened the mobile page so sheets opened off screen | Yes, both |
| 6 Free company at the limit (Sneha) | Pass | Deep link to a request at 0 unlocks opened the confirm sheet instead of the paywall | Yes |
| 7 Company in review (Rahul) | Pass | None | |
| 8 Hiring manager (Arjun) | Pass | None | |
| 9 MIYO desk day (Divya, Yusuf) | Pass | Info responses could skip the desk queue | Yes, they always return to manual review |

Other fixes from the a11y pass: gold text on light surfaces moved to ink or stone for contrast, rubric squares labelled as one image, playback speed label matches its visible text, scrollable tables and the pipeline board are focusable regions.

## Screenshots

Under `qa/screenshots/<project>/<role>/` (159 files, git-ignored):

- public: 01-landing, 01-login-cards, 02-pricing-inr, 02-unknown-email, 03-pricing-aed, 04-login, 05-share-page, 06-share-expired
- candidate: 01-home-empty, 01-step1 … 09-roles-for-you (25 per project)
- recruiter: 01-deck-desktop, 02-deck-mobile, 03-card-chips, 04-confirm-sheet, 05-paywall, 06-end-of-deck, billing, checkout, invoices, Select, pipeline, thread, team, analytics (36 per project)
- admin (desktop): 01-home … 17-settings, 04-admin-select-editor, 08-admin-queue, 09-admin-case, 16-company-detail
- system: `qa/screenshots/desktop/system/components.png`

## Deviations from the PRDs

- `src/proxy.ts` instead of `middleware.ts`: Next.js 16 renamed the file.
- Seeded sample clips carry captions as WebVTT only, not burned into the video.
- Candidate microcopy that used "She has 48 hours" uses the candidate's first name instead, so no pronoun is assumed.
- Joining a company by email domain auto-joins without a seat (PRD_01 §15); §2 and §4.3 imply approval first. §15 was followed.
- Chart palette: the brand palette fails the dataviz lightness and chroma checks but passes colour-blind separation; every chart has a legend, a table view and CSV download.
- Gold text (`gold-700`) is below 4.5:1 on paper and white, so small gold text became ink or stone; gold stays on borders, icons and fills.
- Headless Chromium on macOS hangs on fake audio capture, so the e2e fixtures add a synthetic WebAudio microphone track. Real browsers use the real microphone.
- The console guard ignores the browser's own "Failed to load resource" log for expected 4xx API responses; 5xx responses still fail a test.
- Rate limits are keyed by IP and account.

## Known issues and TBDs

- All providers run as mocks (AI, KYB, payments, storage, ATS, email). Live adapters are stubs that fall back to mocks without keys.
- KYB vendor, payment gateway accounts, R2/S3 bucket and live ATS endpoint are TBD.
- Deployment on Vercel uses a per-instance SQLite copy in `/tmp` seeded at build time: data resets on cold starts and is not shared between instances. A managed Postgres and object storage are needed before real users.
- Next.js lint warns about `window.location.href` navigation in a few client components (used to force a full reload after session changes).
- The private-beta gate is off until `BETA_ACCESS_CODE` is set on the Vercel beta project.
- No Content-Security-Policy yet (see `qa/SECURITY_REPORT.md`).
