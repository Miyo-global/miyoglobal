# Beta MIYO Global: PRD pack (start here)

Version 1.0 · 10 Dec 2026 · Product: beta.miyoglobal.com · Prepared for: Claude Code build

## What we're building

A video-first, swipe-based hiring app for India and the UAE, modelled on Tal (tal.club) and adapted for MIYO Global, a staffing company.

- **Candidates** record a 60-second pitch from three guided prompts, prove skills with AI-scored exams and a short AI interview, and stay anonymous ("Ananya R.") until they accept a match. Always free.
- **Companies** verify themselves (GST, MCA, DPIIT, UAE trade licence, D-U-N-S), post roles with a pay band, and swipe a blind deck of ranked pitches. Swiping is free; **requesting a match costs one unlock**; the Free Trial gives **5 unlocks a month**.
- On a match, names are revealed, the company has **48 hours to reply**, and the two sides chat, schedule interviews and move through a simple pipeline to a hire, which is sent to the MIYO ATS.
- **MIYO Select** (working name): a company pays a fixed fee and the MIYO desk delivers a screened shortlist of 3–5 in 7 days, like Tal Select.
- **The MIYO desk** runs everything from an admin console: pitch reviews, company verification, flagged assessments, Select, reports, payments, analytics.

Everything runs locally with **mock adapters** (AI, verification, payments, storage, ATS) and **seeded demo accounts with one-click login**. No API keys needed.

## What Tal does and where we differ (short)

| | Tal | MIYO Beta |
|---|---|---|
| Card | Video, interview score, pay, name and photo | Video pitch, fit score with reasons, pay **band**, **blind** until match |
| Contact | Direct message any time | Mutual opt-in, then 48 h reply rule and a public Reliability score |
| Verification | "Verified inbox", method not public | Documented registry checks and trust tiers |
| Money | Paid plans for talent and bosses | Free for candidates; companies pay per match request (unlocks) |
| Managed option | Tal Select | MIYO Select, run by our staffing desk |
| Market | Bengaluru tech | India and the UAE, any skill a client needs; INR and AED |

## Files in this pack

| File | What it is |
|---|---|
| `00_README.md` | This file: overview, build order, route map, glossary |
| `MASTER_PROMPT.md` | The one prompt to give Claude Code |
| `DESIGN_SYSTEM.md` | Colours, type, spacing, motion, components, copy rules, banned patterns, design lint. **Binding** |
| `TECH_STACK.md` | Stack, project layout, API conventions, mock adapters, demo clock, env var names, scripts |
| `DATA_MODEL.md` | Every entity and field, ER diagram |
| `SEED_DATA.md` | Exact demo accounts, companies, roles, matches, payments and fixtures |
| `AUTH_QUICK_LOGIN.md` | Short spec for the seeded one-click login |
| `PRD_01_ONBOARDING.md` | Role setup after first login (candidate and company) |
| `PRD_02_CANDIDATE_PROFILE_AND_PITCH.md` | Profile blocks, 60-second pitch recorder, desk review, blind rules |
| `PRD_03_AI_INTERVIEW_EXAM_SCORECARD.md` | Skill exams, AI video interview, score card, integrity, human review |
| `PRD_04_COMPANY_VERIFICATION.md` | GST / MCA / DPIIT / Udyam / UAE licence / D-U-N-S checks, tiers, admin queue |
| `PRD_05_JOB_POSTING.md` | Roles, pay bands, plan limits, share links |
| `PRD_06_SWIPE_DECK_AND_MATCHING.md` | Both decks, ranking, fit score, pay band, unlock ledger, 48 h rules, reliability |
| `PRD_07_MATCHES_CHAT_PIPELINE_SELECT.md` | Chat, video questions, interviews, pipeline, hire webhook, MIYO Select |
| `PRD_08_PLANS_PAYMENTS_ADMIN_ANALYTICS.md` | Plans, mock checkout, GST/VAT invoices, admin console, analytics |
| `QA_BROWSER_VERIFICATION.md` | Playwright specs, screenshots, manual click-through, QA report format |

Each PRD has the same sections: 1 Problem and goal · 2 Users and roles · 3 User stories with acceptance criteria · 4 Screens and states · 5 Flow (mermaid) · 6 Business rules · 7 Core logic (pseudocode) · 8 Data · 9 API · 10 Edge cases · 11 Analytics events · 12 Success metrics · 13 Out of scope · 14 QA checklist · 15 Open questions.

## Build order

PRD file numbers follow the user's path through the product. The **build order** follows dependencies:

| Step | Build | From |
|---|---|---|
| 1 | Scaffold Next.js + TypeScript + Tailwind; tokens as CSS variables; fonts; `icons.ts`; ESLint, Prettier, `design-lint.ts`; `.gitignore`; `.env.example` | TECH_STACK, DESIGN_SYSTEM |
| 2 | UI primitives and domain components with all states; `/dev/components` gallery | DESIGN_SYSTEM §7 |
| 3 | Prisma schema, migrations, demo clock, `track()`, audit helper, all mock adapters, sample video script, full seed | DATA_MODEL, TECH_STACK §4–5, SEED_DATA |
| 4 | Quick login, session, middleware, demo banner, three app shells (candidate tab bar, recruiter sidebar, admin sidebar) | AUTH_QUICK_LOGIN |
| 5 | Onboarding | PRD_01 |
| 6 | Candidate profile, pitch recorder, preview, publish; admin pitch queue | PRD_02 |
| 7 | Company profile, verification, admin verification queue | PRD_04 |
| 8 | Roles, share links | PRD_05 |
| 9 | Plans, subscription, unlock ledger (billing core only), then both decks, matching, 48 h rules, reliability | PRD_08 §6–7 (core), PRD_06 |
| 10 | Assessments and score cards; admin assessment queue | PRD_03 |
| 11 | Matches, chat, interviews, pipeline, hire webhook, MIYO Select (company + admin) | PRD_07 |
| 12 | Checkout, invoices, team and seats, recruiter analytics, rest of admin, admin analytics | PRD_08 |
| 13 | Public pages: landing, pricing, legal stubs (privacy, terms, recruitment notice), `/share/[token]`, 404 and error pages | PRD_05, PRD_08, DESIGN_SYSTEM |
| 14 | Unit tests, Playwright specs, a11y, design checks, manual click-through, `qa/QA_REPORT.md` | QA_BROWSER_VERIFICATION |

Commit after each step with a clear message. Run `npm run lint && npm run typecheck && npm test` at the end of every step.

## Route map

| Area | Routes |
|---|---|
| Public | `/`, `/pricing`, `/login`, `/share/[token]`, `/legal/privacy`, `/legal/terms`, `/legal/recruitment-notice` |
| Shared | `/onboarding`, `/onboarding/join-requested` |
| Candidate `/c` | `/c/home`, `/c/pitch`, `/c/pitch/preview`, `/c/profile`, `/c/profile/preview`, `/c/assessments`, `/c/assessments/[id]/start`, `/c/assessments/[id]/exam`, `/c/assessments/[id]/interview`, `/c/assessments/[id]/result`, `/c/roles`, `/c/roles/interested`, `/c/matches`, `/c/matches/[id]`, `/c/notifications`, `/c/settings` |
| Recruiter `/r` | `/r/home`, `/r/company`, `/r/company/verify`, `/r/roles`, `/r/roles/new`, `/r/roles/[id]`, `/r/roles/[id]/edit`, `/r/deck/[roleId]`, `/r/shortlist`, `/r/candidates/[id]`, `/r/matches`, `/r/matches/[id]`, `/r/pipeline`, `/r/select`, `/r/select/[id]`, `/r/billing`, `/r/billing/checkout/[sessionId]`, `/r/billing/invoices/[number]`, `/r/team`, `/r/analytics`, `/r/notifications` |
| Admin `/admin` | `/admin`, `/admin/analytics`, `/admin/pitches`, `/admin/verification`, `/admin/verification/[caseId]`, `/admin/assessments`, `/admin/select`, `/admin/select/[id]`, `/admin/reports`, `/admin/certificates`, `/admin/users`, `/admin/users/[id]`, `/admin/companies`, `/admin/companies/[id]`, `/admin/roles`, `/admin/payments`, `/admin/webhooks`, `/admin/plans`, `/admin/audit`, `/admin/settings` |
| Dev only | `/dev/components`, `/api/dev/*` (when `DEMO_TOOLS_ENABLED=true`) |

Recruiter home `/r/home` shows: verification status, unlocks left, open roles with `Open deck`, matches needing a reply (timers), Select status, and a `Post a role` action when there are none.

## Glossary

| Term | Meaning |
|---|---|
| Pitch | The candidate's 60-second video from three 20-second prompts |
| Blind / blind first | Company sees first name + last initial, no contact details, employer descriptors only, until the candidate accepts |
| Deck | Ranked stack of cards. Company deck = candidates for one role. Candidate deck = "Roles for you" |
| Fit score | 0–100 score of a candidate for a role, with three reasons (PRD_06 §7.1) |
| Pay band chip | In-Band, Stretch or Out-of-Band, comparing the candidate's expected pay with the role's band |
| Unlock | One match request. Free Trial: 5 a month. Swiping, passing, shortlisting are free |
| Match request | A company asking to talk to a candidate; candidate has 48 h to accept |
| Match | Both sides agreed; identities revealed; chat open |
| Reliability | Share of matches where a company replied within 48 h, last 90 days |
| Trust tier | Basic, Verified or Trusted, from verification points |
| MIYO desk | MIYO Global's recruiters, using the admin console |
| MIYO Select | Paid managed shortlist service run by the desk (working name) |
| LPA | Lakh per annum (₹1,00,000 a year) |
| GST / VAT | Indian Goods and Services Tax (18%) / UAE Value Added Tax (5%) |
| IST / GST (time) | India Standard Time (UTC+5:30) / Gulf Standard Time (UTC+4). Where "GST" could mean tax or time, write "GST (UAE)" for time |

## TBDs to confirm with Manasa

Collected from all PRDs. The build uses the default shown.

| Topic | Default in this build |
|---|---|
| AED plan prices and extra unlock | AED 549 Growth, AED 1,849 Team, AED 15 per unlock |
| MIYO Select name, fee and guarantee | "MIYO Select", ₹25,000 / AED 1,099 per role + tax, refund if fewer than 3 delivered |
| Purchased unlocks expiry | Never expire |
| Refund on candidate decline | No refund |
| Exam pass mark, cool-offs, expiry | 70; exam 30 days; interview 14 days; scores expire after 12 months |
| Trust points and tier thresholds | As in PRD_04 §6 (from the knowledge base proposal) |
| Basic tier monthly cap | 2 match requests |
| Pitch review SLA | One working day, Mon–Sat |
| Seller GSTIN and UAE TRN on invoices | Placeholder text |
| INR per AED rate | 22.7, admin-editable |
| Candidate-side job browse (like Tal's jobs page) | Not built; "Roles for you" deck only |
| Full names on Select shortlists | Shown (desk confirmed consent) |
| Hire webhook trigger | On `Hired` |
| Real providers (AI, KYB, payments, video storage) | Mock only |
