# QA report: MIYO Select private beta

Date: 16 Dec 2026 (IST). Branch `feat/select-private-beta` into `beta`.
Earlier results for the 11 Dec release are in this file's history.

## What ran

| Check | Where | Result |
| --- | --- | --- |
| Baseline e2e on `743351d`, before any change | SQLite, Chromium desktop and Pixel 7 profile | 140 passed, 8 skipped |
| Lint, formatting, design lint, types, production build | Release candidate | Pass |
| Unit and service tests | SQLite | 126 passed |
| Unit and service tests, races included | Postgres 18, throwaway local server | 126 passed |
| E2e on the release candidate | SQLite, Chromium desktop and Pixel 7 profile | 152 passed, 8 skipped, 0 failed |
| Upgrade of a populated old database | Postgres 18: old schema and seed, one legacy person, one tester edit | Schema applied with no data-loss prompt, all rows kept, edit kept, second data update added nothing |
| Hosted-like run: gate on, accounts closed, `NEXT_PUBLIC_ENV=beta` | Postgres 18, Chromium and WebKit at 390 px | Gate, 15 of 15 sample people, swipe, shortlist, video playback, no console errors |

The 8 skips are desk-console and keyboard tests that only run on the desktop profile.

Accessibility: axe with WCAG 2.0 to 2.2 A and AA rules, no serious or critical findings on 22 page visits per
profile. Text and control contrast is measured from the real colour tokens in `src/lib/__tests__/contrast.test.ts`.
Decision buttons are checked for clipping at 320 px.

Landing page, production build, local machine: layout shift 0, about 160 KB transferred before compression
headers are counted. Local timing says nothing about a real network.

## Acceptance cases

| Case | Status | Evidence |
| --- | --- | --- |
| A01 Gate and deep link | Pass | Hosted-like run; proposition on the gate, path kept, OAuth answer dropped when the pass ran out |
| A02 Explain the offer uncoached | **Not tested** | Needs a person who has not seen it |
| A03 15 sample people | Pass | `e2e/01`, `workspace.test.ts` |
| A04 Password sign-up, code, reset, sign-out | Pass, local mail sink | `e2e/15`, `accounts.test.ts`. **Real mail delivery not tested** |
| A05 Google and X | **Blocked** for real accounts | Our side tested with the provider's network stubbed: sign-in, cancel, no email, forged token, conflict, link, unlink |
| A06 Sameer, Neha, pause | Pass | `e2e/03`, `select.test.ts` |
| A07 17 published profiles | Pass | `seed.test.ts`, `e2e/00`: distinct portraits, matching text |
| A08 Swipe, scroll, tap, undo, keyboard | Pass | `e2e/00`, `e2e/07`, `swipe.test.ts` |
| A09 Last credit, parallel requests, expiry, decline | Pass | `e2e/07`, `e2e/13`, on both databases at service level |
| A10 Seat, billing and company limits | Pass | `e2e/13`, `select.test.ts` |
| A11 INR and AED briefs | Pass | `select.test.ts`, `e2e/09` |
| A12 Publish 2, 3, 5, 6, repeat | Pass | `select.test.ts`, `e2e/09` |
| A13 Withdraw before and after | Pass | `select.test.ts`, `e2e/09`, résumé included. A media link already issued works for up to 10 minutes |
| A14 Interview, pass, retry, time | Pass | `select.test.ts`, `e2e/08`, `e2e/09` |
| A15 Totals agree with records | Pass | `select-report.test.ts` |
| A16 Existing flows | Pass | All earlier specs |
| A17 Seed twice, additive update | Pass | `seed.test.ts`, Postgres upgrade above |
| A18 Clean build, missing keys | Pass | Hosted-like run |

## Found and fixed on the way

Two independent reviews of the diff and the test runs found about 30 issues between them. The ones that mattered most:

- Someone could sign up with another person's address and keep their own password on it once the owner confirmed.
- An old session could move an account to a different mailbox.
- Contact details stayed open after some withdrawals, after an account was closed, and on expired matches.
- "Full refund until someone is added" stopped working when the desk claimed the order, and closing a role kept the fee.
- Permission that ran out after publication could never be asked for again.
- Account ids relied on a database default Postgres does not have, so every real sign-up would have failed there.
- Undo and Retry could act on a different person from the one on screen.
- On a 375 px phone the Shortlist button was cut off by its card.

Each has a regression test except the layout of the desk editor and checkout wording.

## Known limits

- Verified accounts open `/account` only. There is no workspace for real companies or candidates yet.
- Physical phone camera and microphone were not tested; the recorder was tested with a simulated device.
- Staff accounts with a second factor do not exist. Nobody real should run the desk on this build.
- AI scores, company registry checks, ATS sends and payments are simulated, and labelled so.
- Rate limits for sample sign-in and the access code are kept per server instance. Account limits are shared.
- `npm audit --omit=dev` reports 4 high findings, all inside the Prisma command-line tool's config loader (`effect`,
  `deepmerge-ts`). It runs at build time on our own files, was there before this release, and the offered fix is a
  Prisma downgrade, so it was left.
- Legal pages are placeholders until counsel signs them off.

## Verdict

- Private demonstration with sample data: ready.
- Real candidates or paying companies: **not ready**. It needs mail delivery, provider registrations, a verified
  workspace, staff accounts with a second factor, reviewed consent wording, and an erasure process.
