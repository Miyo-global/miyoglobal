# Browser verification: MIYO beta

Date: 11 Dec 2026 (IST).

## 1. Local, production build

Every journey below runs in Chromium against `next build && next start`, on a 1280 × 800 desktop and a Pixel 7 phone (412 px). Each test fails on any console error, page error or 5xx response. Screenshots are saved under `qa/screenshots/<project>/<role>/` (git-ignored).

| # | Journey | Persona | Spec |
| --- | --- | --- | --- |
| 1 | Public pages, pricing in INR and AED, noindex | Visitor | 00 |
| 2 | Quick login lands each persona on the right page; role guards; logout | All | 01 |
| 3 | New candidate onboarding to the recorder | Sameer | 02 |
| 4 | Record, review, retake, desk approval, publish, pause, resume | Sameer, Divya | 03 |
| 5 | Skill exam end to end with auto-submit, integrity flag, AI interview and human review | Ananya, Divya | 04 |
| 6 | New UAE company auto-verifies; Indian company with a cancelled GSTIN goes to manual review | Fatima | 05 |
| 7 | Company in manual review, desk approves, role published | Rahul, Divya | 05 |
| 8 | Role form, plan limits, publish, close with refunds; share links blind and expiring | Kavya, Omar | 06 |
| 9 | Deck order, filters, keyboard shortcuts and undo; swipe on mobile | Kavya | 07 |
| 10 | Instant match, request, last unlock, paywall, buy unlocks | Kavya, Sneha | 07 |
| 11 | Candidate accepts and identity is revealed only then; decline with reason | Ananya, Rohan | 07 |
| 12 | 48-hour request expiry with refund | Kavya | 07 |
| 13 | Roles for you: candidate swipes verified roles | Ananya | 07 |
| 14 | Chat reply timers, video question and answer | Omar, Aisha | 08 |
| 15 | Interview proposal, slot pick, calendar file | Omar, Aisha | 08 |
| 16 | Pipeline moves (drag and menu), mark hired, signed ATS webhook, withdraw, report | Omar | 08 |
| 17 | MIYO Select: request by UPI, desk builds shortlist, recruiter interviews and passes | Kavya, Divya, Omar | 09 |
| 18 | Billing: locked analytics, upgrade with invoice, UPI success and failure, checkout expiry, bank transfer, downgrade | Sneha, Omar, Kavya, Yusuf | 10 |
| 19 | Admin desk: every page, suspend and reactivate, ledger adjustment with audit, demo clock | Divya | 11 |
| 20 | Accessibility: axe on key screens, keyboard-only deck, reduced motion | Several | 12 |

Plus security and system states (spec 13) and the route sweep of pages no journey opens (spec 14). Route-by-route coverage is in `docs/ROUTE_COVERAGE.md`.

### Responsive checks

Specs run at 412 px (Pixel 7) and 1280 px. A scripted pass on the production build loaded 23 pages (public, candidate, recruiter, admin, including the deck) at 320, 768 and 1920 px and checked for horizontal overflow. It found three: the public header and the home page's match row at 320 px, and an invisible disabled-button tooltip at 768 px. All three were fixed; the rerun is clean on all 69 page loads.

### Lighthouse 13 (local production build, default mobile preset with simulated throttling)

| Page | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- |
| `/` | 100 | 100 | 100 | 66 |
| `/pricing` | 100 | 100 | 100 | 66 |
| `/login` | 98 | 100 | 100 | 66 |
| `/legal/privacy` | 98 | 100 | 100 | 66 |
| `/c/home` (Ananya) | 99 | 100 | 100 | 66 |
| `/c/matches` | 99 | 100 | 100 | 66 |
| `/c/profile` | 100 | 100 | 100 | 66 |
| `/c/pitch` | 99 | 100 | 100 | 66 |
| `/r/home` (Kavya) | 100 | 100 | 100 | 66 |
| `/r/deck/[MG-0101]` | 99 | 100 | 100 | 66 |
| `/r/billing` | 100 | 100 | 100 | 66 |
| `/r/matches` | 100 | 100 | 100 | 66 |
| `/r/roles/new` | 99 | 100 | 100 | 66 |
| `/admin` (Divya) | 99 | 100 | 100 | 66 |

SEO is 66 on every page only because of `is-crawlable`: the beta sends `noindex, nofollow` on purpose.

## 2. Live, https://beta.miyoglobal.com

The repository is pushed once, so live results after that push are recorded in the final release report in the project thread rather than in this file. The live check covers `/api/health` (env, commit, mock payments), the access gate, quick login for one persona per role, and journeys 4, 9, 10, 11 and 18 above.
