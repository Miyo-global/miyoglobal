# SEED_DATA.md: Beta MIYO Global

Version 1.0 · 10 Dec 2026

Every person, company, number and document here is **fictional**. Email domains use the reserved `.example` TLD so nothing can reach a real inbox. Registry numbers are format-valid but invented and live only in the mock verification fixtures.

The seed is **idempotent**: `npm run db:reset` must always produce exactly this state. Times are relative to the moment the seed runs (`T` = seed time, using the demo clock). Use a fixed RNG seed `20261210` for anything generated.

`seedKey` values are stable and used by Playwright (`data-testid="quick-login-<seedKey>"`).

---

## 1. Plans

| code | name | INR / month | AED / month | Unlocks / month | Open roles | Seats | Features |
|---|---|---|---|---|---|---|---|
| FREE | Free Trial | ₹0 | AED 0 | 5 | 1 | 1 | deck, fit score, 48 h timer |
| GROWTH | Growth | ₹12,500 | AED 549 (TBD (to confirm)) | 50 | 3 | 2 | + asyncQuestions, shareLinks, analytics |
| TEAM | Team | ₹42,000 | AED 1,849 (TBD (to confirm)) | 250 | 10 | 5 | + atsSync, roles and permissions |
| ENTERPRISE | Enterprise | Custom | Custom | custom (−1) | unlimited | unlimited | + sso. "Talk to us" only, no checkout |

- Extra unlock: ₹350 / AED 15 (AED TBD (to confirm)). Tax: 18% GST on INR, 5% VAT on AED.
- INR prices come from the live beta pricing page. AED prices are our conversion at `inr_per_aed = 22.7`, rounded to a psychological price, and must be confirmed by Manasa.
- Settings: `select_fee_inr = 2500000` (₹25,000 per role), `select_fee_aed = 109900` (AED 1,099). Both TBD (to confirm).

## 2. Users

### 2.1 Admins (MIYO desk)

| seedKey | Name | Email | Country | quickLogin |
|---|---|---|---|---|
| admin-divya | Divya Menon | divya.menon@miyoglobal.example | IN | yes · "MIYO desk, Hyderabad" |
| admin-yusuf | Yusuf Rahman | yusuf.rahman@miyoglobal.example | AE | yes · "MIYO desk, Ras Al Khaimah" |

### 2.2 Recruiters

| seedKey | Name | Email | Company | Title | memberRole | Seat | quickLogin and tag |
|---|---|---|---|---|---|---|---|
| rec-kavya | Kavya Reddy | kavya.reddy@northbridgesystems.example | Northbridge Systems | Head of Talent | OWNER | yes | yes · "Growth plan · Trusted" |
| rec-arjun | Arjun Mehta | arjun.mehta@northbridgesystems.example | Northbridge Systems | Engineering Manager | HIRING_MANAGER | yes | no (email login only) |
| rec-sneha | Sneha Iyer | sneha@kesarifintech.example | Kesari Fintech | Co-founder and CTO | OWNER | yes | yes · "Free Trial · 1 unlock left" |
| rec-omar | Omar Al Mansoori | omar.almansoori@alnoorlogistics.example | Al Noor Logistics | HR Director | OWNER | yes | yes · "Team plan · billed in AED" |
| rec-rahul | Rahul Deshpande | rahul.deshpande@halvorsen-india.example | Halvorsen Health Technologies India | Talent Acquisition Lead | OWNER | yes | yes · "Verification in manual review" |
| rec-fatima | Fatima Khan | fatima@dunecrest.example | Dunecrest Technologies | Founder | OWNER | yes | yes · "New company · onboarding not done" (`onboardingStep = ROLE_SETUP`, company not yet created) |

### 2.3 Candidates

Pay is expected pay. LPA = lakh per annum. `qL` = quick-login card shown.

| seedKey | Name | Title | City, country | Yrs | Pay | Notice | Visibility | Skills (level, verifiedBy) | qL |
|---|---|---|---|---|---|---|---|---|---|
| cand-ananya | Ananya Rao | Senior React Developer | Hyderabad, IN | 6 | ₹28 LPA | 30 d | PUBLISHED | React 5 EXAM(91), TypeScript 4 EXAM(84), Next.js 4 NONE, Node.js 3 NONE | yes · "Published pitch · 1 match request waiting" |
| cand-mohammed | Mohammed Aslam | DevOps Engineer | Dubai, AE | 7 | AED 22,000 / mo | 15 d | PUBLISHED | Kubernetes 5 EXAM(88), AWS 4 CERT, Terraform 4 DESK, Docker 4 NONE | yes · "UAE · offer stage with Al Noor" |
| cand-priya | Priya Sharma | Data Analyst | Hyderabad, IN | 3 | ₹12 LPA | 0 | PUBLISHED | SQL 4 EXAM(82), Power BI 4 CERT, Python 3 NONE | no |
| cand-vikram | Vikram Thakur | Cloud Architect | Hyderabad, IN | 11 | ₹48 LPA | 45 d | PUBLISHED | AWS 5 EXAM(93), Terraform 5 DESK, Kubernetes 4 NONE | no |
| cand-deepika | Deepika Nair | Product Designer | Bengaluru, IN | 5 | ₹22 LPA | 30 d | PUBLISHED | Figma 5 DESK, User Research 4 NONE | no |
| cand-rohan | Rohan Kulkarni | Backend Engineer (Go) | Pune, IN | 4 | ₹20 LPA | 60 d | PUBLISHED | Go 4 EXAM(77), PostgreSQL 4 NONE, Docker 3 NONE | no |
| cand-aisha | Aisha Siddiqui | QA Automation Engineer | Abu Dhabi, AE | 5 | AED 15,000 / mo | 30 d | PUBLISHED | Playwright 4 NONE, Selenium 4 CERT, TypeScript 3 NONE | no |
| cand-karthik | Karthik Subramanian | Full-stack Developer | Chennai, IN | 2 | ₹9 LPA | 15 d | PUBLISHED | React 3 EXAM(72), Node.js 3 NONE (exam 68, no badge), Go 2 NONE | no |
| cand-meera | Meera Joshi | Clinical Data Coordinator | Noida, IN | 4 | ₹8.5 LPA | 30 d | PUBLISHED | Clinical Data Management 4 CERT, SQL 2 NONE | no |
| cand-imran | Imran Shaikh | Logistics Operations Supervisor | Sharjah, AE | 8 | AED 9,000 / mo | 30 d | PUBLISHED | Warehouse Operations 5 DESK, SAP EWM 3 NONE | no |
| cand-lakshmi | Lakshmi Venkatesh | Localization Project Manager | Chennai, IN | 6 | ₹16 LPA | 30 d | PUBLISHED | Project Management 4 CERT, Tamil–English Translation 5 DESK | no |
| cand-harini | Harini Krishnan | Frontend Engineer | Bengaluru, IN | 4 | ₹21 LPA | 30 d | PUBLISHED | React 4 EXAM(80), TypeScript 4 NONE | no |
| cand-arnav | Arnav Bhatia | Senior Frontend Engineer | Gurugram, IN (open to IN, AE) | 8 | ₹38 LPA | 90 d | PUBLISHED | React 5 NONE, TypeScript 5 NONE, Next.js 4 NONE | no |
| cand-zoya | Zoya Merchant | React Native Developer | Mumbai, IN | 5 | ₹34 LPA | 30 d | PUBLISHED | React 4 NONE (exam 64, unpublished), TypeScript 4 NONE | no |
| cand-joseph | Joseph Mathew | Warehouse Shift Lead | Dubai, AE | 6 | AED 6,500 / mo | 30 d | PUBLISHED | Warehouse Operations 4 NONE | no |
| cand-faisal | Faisal Qureshi | Fleet Coordinator | Sharjah, AE | 5 | AED 8,000 / mo | 15 d | PUBLISHED | Warehouse Operations 3 NONE, SAP EWM 3 CERT | no |
| cand-ravi | Ravi Pillai | Logistics Supervisor | Kochi, IN (open to AE) | 9 | ₹7.2 LPA | 60 d | PUBLISHED | Warehouse Operations 4 DESK | no |
| cand-neha | Neha Gupta | Data Engineer | Bengaluru, IN | 5 | ₹26 LPA | 30 d | IN_REVIEW (pitch SUBMITTED T−3h) | Python 4 NONE, SQL 4 NONE, AWS 3 NONE | yes · "Pitch waiting for MIYO review" |
| cand-sameer | Sameer Patel | (none) | Ahmedabad, IN | n/a | n/a | n/a | DRAFT, `onboardingStep = ROLE_SETUP` | none | yes · "New account · onboarding not done" |

All candidates have `workModes` that include `HYBRID` unless their role is onsite-only (Imran, Joseph, Faisal, Ravi, Meera: `ONSITE`). Emails follow `firstname.lastname@mail.example`.

For each published candidate seed: `headline`, `employerDisplay`, `whatIBring`, `projectProud`, `myJourney`, 2–4 `Experience` rows (jobs and one education row) with `orgDescriptor` set, and a published Pitch. Write them in plain, specific first-person English, the way a real professional in that city would write. Examples to match in tone:

- **Ananya** · headline "Frontend lead who ships design systems that product teams actually use" · whatIBring "I take a messy component library and turn it into one that 40 engineers reuse. Strong on React performance, accessibility and testing." · projectProud "Rebuilt the checkout for a payments app: page load from 4.1 s to 1.6 s, drop-offs down 18%." · myJourney "Started as a QA intern in Hyderabad, moved to frontend in 2021, now lead a team of five."
- **Mohammed** · headline "DevOps engineer who makes deploys boring" · projectProud "Moved a logistics platform from weekly releases to 40 a day with zero downtime over 14 months."
- **Priya** · headline "Analyst who turns store data into stock decisions" · projectProud "Forecast model that cut stock-outs by a fifth across 60 stores."

Pitch pull quotes (shown on the card, one sentence each):

| Candidate | pullQuote |
|---|---|
| Ananya | "I rebuilt our checkout and cut page load from four seconds to under two." |
| Mohammed | "I moved our deploys from weekly to forty times a day without a single outage." |
| Priya | "My forecast model cut stock-outs by a fifth across 60 stores." |
| Vikram | "I halved our cloud bill while doubling traffic." |
| Deepika | "I sat with 30 kirana owners before drawing a single screen." |
| Rohan | "I rewrote our payments ledger in Go and it hasn't dropped a transaction since." |
| Aisha | "My Playwright suite catches regressions before the morning stand-up." |
| Karthik | "I built and shipped a clinic booking app on my own in my final year." |
| Meera | "I closed a 400-patient trial database with zero open queries at lock." |
| Imran | "I run a 120-person night shift at a Jebel Ali warehouse with 99.2% pick accuracy." |
| Lakshmi | "I've delivered Tamil and Telugu releases for three OTT platforms on schedule." |
| Harini | "I made our dashboard usable with a keyboard and a screen reader." |
| Arnav | "I lead frontend for a product used by two million people a month." |
| Zoya | "I shipped one React Native codebase to Android and iOS for a 300,000-user app." |
| Joseph | "I cut loading-bay turnaround from 50 minutes to 32." |
| Faisal | "I schedule 85 trucks a day across Sharjah and Dubai." |
| Ravi | "Nine years running warehouses in Kerala; ready to move to the UAE." |
| Neha | "I moved our nightly batch jobs to streaming and cut report lag from a day to ten minutes." |

Each pitch has three prompts (`win` 0–20 s, `stack` 20–40 s, `availability` 40–60 s) and a transcript of 110–150 words split across them.

## 3. Companies

| Company (displayName) | legalName (as entered) | Country, city | entityType | Domain | Plan | Currency | verificationStatus / tier / score | Notes |
|---|---|---|---|---|---|---|---|---|
| Northbridge Systems | Northbridge Systems Private Limited | IN, Hyderabad | PRIVATE_LTD | northbridgesystems.example | GROWTH | INR | VERIFIED / TRUSTED / 80 | 3 open roles (at Growth limit). Checks: DNS 10, GSTIN 25, MCA 25, PAN 10, LinkedIn 10 |
| Kesari Fintech | Kesari Fintech Private Limited | IN, Bengaluru | STARTUP_DPIIT | kesarifintech.example | FREE | INR | VERIFIED / VERIFIED / 70 | 4 of 5 unlocks used this month. Checks: DNS 10, GSTIN 25, MCA 25, DPIIT 10 (no PAN or LinkedIn entered) |
| Al Noor Logistics | Al Noor Logistics LLC | AE, Dubai | UAE_MAINLAND | alnoorlogistics.example | TEAM | AED | VERIFIED / VERIFIED / 70 | Uses MIYO Select. Checks: DNS 10, trade licence 35, D-U-N-S 25 |
| Halvorsen Health Technologies India | Halvorsen Health Technologies India Pvt Ltd | IN, Pune | MNC_SUBSIDIARY | halvorsen-india.example | FREE | INR | MANUAL_REVIEW / NONE / 50 | Checks: DNS 10, GSTIN 0 (FAIL, name mismatch), MCA 25, MNC parent 15. Red flag `NAME_MISMATCH`; case in admin queue |
| Dunecrest Technologies | (not created; Fatima creates it in onboarding) | AE, Ras Al Khaimah | UAE_FREE_ZONE | dunecrest.example | FREE on creation | AED | UNVERIFIED | Used to test company onboarding and verification |

Logo monograms: NS, KF, AN, HH, DT.

## 4. Roles

| ref | Company | Title | Family | Seniority | Location, mode | Pay band | Required skills (min level) | Nice to have | Notice max | Status | HM |
|---|---|---|---|---|---|---|---|---|---|---|---|
| MG-0101 | Northbridge | Senior React Developer | ENGINEERING | SENIOR | Hyderabad, HYBRID | ₹24–32 LPA | React 4, TypeScript 4 | Next.js, Node.js | 60 | OPEN | Arjun |
| MG-0102 | Northbridge | Cloud Architect | DEVOPS | LEAD | Hyderabad, HYBRID | ₹40–55 LPA | AWS 4, Terraform 4 | Kubernetes | 60 | OPEN | Arjun |
| MG-0103 | Northbridge | Data Analyst | DATA | MID | Hyderabad, ONSITE | ₹9–13 LPA | SQL 3, Power BI 3 | Python | 30 | OPEN | Kavya |
| MG-0104 | Kesari | Full-stack Engineer (React + Go) | ENGINEERING | MID | Bengaluru, HYBRID | ₹18–28 LPA | React 3 | Go, PostgreSQL | 60 | OPEN | Sneha |
| MG-0105 | Kesari | Product Designer | DESIGN | MID | Bengaluru, HYBRID | ₹16–24 LPA | Figma 4 | User Research | 45 | DRAFT | Sneha |
| MG-0106 | Al Noor | DevOps Engineer | DEVOPS | SENIOR | Dubai, ONSITE | AED 18,000–25,000 / mo | Kubernetes 4, AWS 3 | Terraform | 30 | OPEN | Omar |
| MG-0107 | Al Noor | QA Automation Engineer | QA | MID | Dubai, HYBRID | AED 12,000–16,000 / mo | Playwright 3 | Selenium, TypeScript | 30 | OPEN | Omar |
| MG-0108 | Al Noor | Logistics Operations Supervisor | OPERATIONS | SENIOR | Dubai (Jebel Ali), ONSITE | AED 7,000–10,000 / mo | Warehouse Operations 4 | SAP EWM | 60 | OPEN | Omar |
| MG-0109 | Halvorsen | Clinical Data Coordinator | HEALTHCARE | MID | Pune, ONSITE | ₹6–9 LPA | Clinical Data Management 3 | SQL | 45 | DRAFT | Rahul |

Each role gets a 2-sentence summary, 4 responsibilities, 4 must-haves and 2 nice-to-haves written plainly. MG-0101 and MG-0106 have two async video questions, e.g. "Walk us through a performance problem you fixed in React. What did you measure?"

## 5. Verification fixtures (mock registry)

`src/server/adapters/verification/fixtures.ts`. Anything format-valid that is not listed returns `NOT_FOUND`.

| Kind | Number | Registry returns |
|---|---|---|
| GSTIN | 36AABCN4821K1Z7 | ACTIVE · legal name "NORTHBRIDGE SYSTEMS PRIVATE LIMITED" · Telangana · PAN AABCN4821K |
| MCA CIN | U72900TG2016PTC110482 | ACTIVE · Northbridge Systems Private Limited · incorporated 2016-04-11 |
| PAN | AABCN4821K | Matches GSTIN and CIN |
| LinkedIn | linkedin.com/company/northbridge-systems-demo | 180 employees, domain matches |
| GSTIN | 29AAFCK7315M1ZQ | ACTIVE · "KESARI FINTECH PRIVATE LIMITED" · Karnataka |
| MCA CIN | U66190KA2021PTC149873 | ACTIVE · incorporated 2021-08-02 |
| DPIIT | DIPP84213 | Recognised startup, valid to 2031 |
| GSTIN | 27AADCH2290P1Z2 | ACTIVE · legal name "HALVORSEN MEDICAL TECHNOLOGIES INDIA PRIVATE LIMITED" (does not match entered name → `NAME_MISMATCH`) |
| MCA CIN | U33100PN2012FTC143377 | ACTIVE · foreign subsidiary · parent Halvorsen Medical AS |
| D-U-N-S | 731245690 | Halvorsen Medical AS, Oslo, Norway |
| Trade licence | DED-1048213 (Dubai Department of Economy and Tourism) | ACTIVE · Al Noor Logistics LLC · expires 2027-06-30 |
| D-U-N-S | 565118904 | Al Noor Logistics LLC, Dubai |
| Trade licence | RAKDAO-0072291 (RAK Digital Assets Oasis) | ACTIVE · Dunecrest Technologies FZ-LLC |
| GSTIN | 27AAACX0000X1Z5 | CANCELLED (test number: red flag `GSTIN_CANCELLED`) |
| MCA CIN | U74999MH2010PTC000001 | STRIKE_OFF (test number: red flag `COMPANY_STRUCK_OFF`) |

Domain checks: any `*.example` domain passes DNS with a fixed age of "registered 2016" (this includes `dunecrest.example`), except a domain containing `new`, which returns "registered 12 days ago" (red flag `DOMAIN_TOO_NEW`). LinkedIn check: only `linkedin.com/company/northbridge-systems-demo` is found; any other URL returns `NOT_FOUND`.

## 6. Pitch videos and posters

`scripts/make-sample-videos.ts` uses `ffmpeg-static` to render, for each published candidate and Neha:

- 540 × 960, H.264 MP4, 24 fps, duration 54–60 s, silent AAC track (so the player's audio controls work).
- Background `#060f1d`; the candidate's first initial in Source Serif 4 at 280 px in `#eed39a`, centred in the upper third; a 4-px `#e0b458` progress bar along the bottom.
- Prompt label at the top (`1 · A recent win`, `2 · Your stack`, `3 · When you can start`) and the transcript burned in as captions, timed to the prompt ranges.
- Font for `drawtext`: use the TTF files from `@fontsource/source-serif-4` and `@fontsource/ibm-plex-sans` (installed as dev dependencies), so no system fonts are needed.
- Poster: frame at 1 s, JPG.
- Also writes the matching WebVTT file.
- Output to `public/seed-media/` is gitignored; the seed copies files into local storage under `pitches/<candidateId>/v1.*`.

No real faces or voices are used on purpose. If ffmpeg fails, the script writes poster-only placeholders and the player shows the transcript with the note `Sample video not generated on this machine.`

## 7. Assessments

| Candidate | Type | Skill / role | Status | Score | Published | Notes |
|---|---|---|---|---|---|---|
| Ananya | EXAM | React | SCORED | 91 | yes | taken T−12 d |
| Ananya | EXAM | TypeScript | SCORED | 84 | yes | |
| Ananya | INTERVIEW | Senior React Developer | SCORED | 86 (STRONG) | yes | reviewed by Divya |
| Mohammed | EXAM | Kubernetes | SCORED | 88 | yes | |
| Mohammed | INTERVIEW | DevOps Engineer | SCORED | 79 (SOLID) | yes | |
| Vikram | EXAM | AWS | SCORED | 93 | yes | |
| Priya | EXAM | SQL | SCORED | 82 | yes | |
| Rohan | EXAM | Go | SCORED | 77 | yes | |
| Karthik | EXAM | React | SCORED | 72 | yes | |
| Karthik | EXAM | Node.js | SCORED | 68 | no | `retakeAvailableAt` T+18 d |
| Harini | EXAM | React | SCORED | 80 | yes | |
| Harini | INTERVIEW | Frontend Engineer | SCORED | 74 (SOLID) | yes | |
| Zoya | EXAM | React | SCORED | 64 | no | |
| Aisha | INTERVIEW | QA Automation Engineer | FLAGGED | 81 | no | integrity: 4 tab switches → admin queue |
| Lakshmi | INTERVIEW | Localization Project Manager | HUMAN_REVIEW | 58 (MIXED) | no | candidate requested human review |

Question bank: for each skill with `hasExam` (React, TypeScript, Node.js, Go, SQL, Python, AWS, Kubernetes), seed **12 correct, real multiple-choice questions** (4 options, one correct, difficulty 1–3) and **2 short tasks** (a prompt answerable in under 150 words or 15 lines of code). For the AI interview, seed **6 questions per role family** (the mock `generateInterviewQuestions` in PRD_03 §7.1 picks 4 of them). Questions must be accurate; no placeholder text.

## 8. Swipes, matches, chats

Swipes. Company side: Northbridge on MG-0101 has PASS on Deepika; Northbridge on MG-0102 has SHORTLIST on Mohammed (so `/r/shortlist` is not empty). Candidate side: Harini INTERESTED in MG-0101 (used by the instant-match test); Rohan NOT_FOR_ME on MG-0104. Do **not** seed an INTERESTED swipe by Ananya on MG-0104: with auto-reveal on, it would have turned M2 into an instant match.

| # | Role | Candidate | Source | Status / stage | Timing | Unlock |
|---|---|---|---|---|---|---|
| M1 | MG-0101 | Ananya | DECK | ACTIVE / INTERVIEW_SCHEDULED | requested T−6 d, accepted T−5 d, company replied T−5 d | Northbridge |
| M2 | MG-0104 | Ananya | DECK | REQUESTED | requested T−10 h, `respondBy` T+38 h | Kesari #1 |
| M3 | MG-0104 | Karthik | DECK | ACTIVE / NEW | accepted T−42 h, `companyReplyBy` T+6 h, no company message yet (timer shows warning) | Kesari #2 |
| M4 | MG-0104 | Rohan | DECK | DECLINED | declined T−3 d, reason "Looking for backend-only roles" | Kesari #3 |
| M5 | MG-0104 | Priya | DECK | DECLINED | declined T−8 d | Kesari #4 |
| M6 | MG-0106 | Mohammed | DECK | ACTIVE / OFFER | accepted T−15 d | Al Noor |
| M7 | MG-0107 | Aisha | DECK | ACTIVE / CHATTING | accepted T−2 d | Al Noor |
| M8 | MG-0108 | Imran | SELECT | ACTIVE / INTERVIEW_SCHEDULED | from S1, no unlock | none |
| M9 | MG-0102 | Vikram | DECK | EXPIRED (COMPANY_NO_REPLY) | accepted T−20 d, no reply in 48 h | Northbridge |
| M10 | MG-0103 | Priya | DECK | ACTIVE / CHATTING | accepted T−4 d | Northbridge |
| M11 | MG-0103 | Meera | DECK | CLOSED (NOT_A_FIT) | T−25 d | Northbridge |
| M12 | MG-0101 | Karthik | DECK | CLOSED (CANDIDATE_WITHDREW) | T−30 d | Northbridge |

Resulting reliability: Northbridge has 5 accepted matches (M1, M9, M10, M11, M12) and replied in time in 4 → **80%**. Al Noor 3/3 → **100%**. Kesari 1 accepted, replied 0 so far → `New` (under 3).

Ledger for the current month (`periodKey` = month of T):
- Every MATCH_REQUEST ledger row uses the `periodKey` of its match's `requestedAt`. Earlier months get their own MONTHLY_GRANT rows.
- Northbridge: +50 MONTHLY_GRANT plus −1 per Northbridge match requested this month. Tests read the remaining count from `GET /api/billing/unlocks`, not from a constant.
- Kesari: +5 MONTHLY_GRANT, −4 MATCH_REQUEST (M2–M5) → **1 remaining**. Hard requirement for the paywall test: if T is in the first 8 days of a month, place M4 and M5 at T−1 d and T−2 d instead so all four fall in the current month.
- Al Noor: +250 MONTHLY_GRANT plus −1 per Al Noor deck match this month. Halvorsen: +5.

Chats (write natural, short messages, no emoji):
- **M1 (Kavya/Arjun ↔ Ananya), 6 messages:** system match line; Arjun: "Hi Ananya, Arjun here, I run the web team at Northbridge. Your checkout rebuild is close to what we need on our merchant dashboard. Free for 30 minutes this week?"; Ananya: "Hi Arjun, thanks. Thursday or Friday after 3 pm works."; Arjun proposes interview (3 slots); Ananya picks one; system "Interview confirmed: Fri 12 Dec, 15:30 IST, 45 min, video call."
- **M6 (Omar ↔ Mohammed), 8 messages** ending with Omar: "We've sent the offer letter to your email. AED 23,500 a month plus housing allowance. Can you confirm your notice period with your current employer?"
- **M7 (Omar ↔ Aisha), 3 messages.** **M10 (Kavya ↔ Priya), 4 messages.** **M3**: only the system line.

Interviews: M1 CONFIRMED at T+2 d 15:30 IST, 45 min, VIDEO, link `https://meet.example/northbridge-ananya`. M8 CONFIRMED at T+1 d 10:00 GST, ONSITE, "Al Noor Logistics, Jebel Ali Free Zone, Gate 4".

## 9. MIYO Select

| # | Company | Role | Status | Assigned | Due | Fee | Shortlist |
|---|---|---|---|---|---|---|---|
| S1 | Al Noor | MG-0108 | SHORTLIST_READY | Yusuf | T−1 d (delivered T−2 d) | AED 1,099 + VAT, paid | Imran (rank 1, 92, INTERVIEW → M8), Faisal (2, 85, PENDING), Joseph (3, 81, PENDING), Ravi (4, 74, PENDING) |
| S2 | Northbridge | MG-0102 | IN_PROGRESS | Divya | T+4 d | ₹25,000 + GST, paid | empty (admin builds it in QA) |

S1 stats: scored 140, contacted 18, interested 9, screened 6. Write `whyPicked`, `strengths` and `worthAsking` for each S1 candidate, e.g. Faisal: whyPicked "Schedules 85 trucks a day across two emirates; knows SAP EWM and has a valid UAE licence." strengths ["Route planning", "SAP EWM certified", "Can start in 15 days"] worthAsking ["Has not managed more than 20 people", "Pay ask is near the top of the band"].

## 10. Payments and invoices

| Company | What | Amount | Tax | Total | Method | Status | When |
|---|---|---|---|---|---|---|---|
| Northbridge | Growth, each of the last 3 months | ₹12,500 | ₹2,250 | ₹14,750 | CARD ·4242 | SUCCEEDED | T−60 d, T−30 d, start of current month |
| Northbridge | Select fee S2 | ₹25,000 | ₹4,500 | ₹29,500 | UPI success@miyo | SUCCEEDED | T−3 d |
| Al Noor | Team, last 2 months | AED 1,849 | AED 92.45 | AED 1,941.45 | CARD ·4242 | SUCCEEDED | T−30 d, current month |
| Al Noor | Select fee S1 | AED 1,099 | AED 54.95 | AED 1,153.95 | BANK_TRANSFER | SUCCEEDED (marked paid by Yusuf) | T−9 d |
| Kesari | Growth attempt | ₹12,500 | ₹2,250 | ₹14,750 | CARD ·0002 | FAILED "Card declined by bank" | T−1 d |

Each SUCCEEDED payment has an Invoice. Billing names and addresses are fictional, e.g. "Northbridge Systems Private Limited, Plot 14, Hitec City Phase 2, Hyderabad 500081, GSTIN 36AABCN4821K1Z7".

## 11. Other records

- Notifications: Ananya has 2 unread (M2 request, interview reminder). Kavya has 1 unread (S2 accepted by desk). Sneha has 1 unread "Karthik accepted. Send your first message within 6 hours."
- Report: seed **one** OPEN report. Joseph Mathew reports Al Noor Logistics: "Asked for my passport copy before any interview." It tests the admin reports view.
- AuditLog: verification approvals for Northbridge, Kesari and Al Noor by Divya / Yusuf; Neha's pitch submission.
- Analytics events: generate 60 days of synthetic history with RNG seed `20261210` so admin charts are not empty: ~40 `auth_login` a day, ~180 `deck_card_viewed`, ~60 `deck_swipe`, ~6 `match_requested`, ~4 `match_accepted`, ~2 `pitch_submitted`, ~3 `assessment_completed`, weekday peaks, lower weekends. Mark them `props.synthetic = true`; the admin analytics page shows a small note `Includes generated sample history`.
