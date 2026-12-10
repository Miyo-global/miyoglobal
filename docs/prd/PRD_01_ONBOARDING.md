# PRD 01: Onboarding after login (role setup)

Version 1.0 · 10 Dec 2026 · Depends on: AUTH_QUICK_LOGIN, DATA_MODEL, DESIGN_SYSTEM

## 1. Problem and goal

A new person who signs in has no profile, no company and no idea what happens next. If onboarding is long, candidates drop before recording a pitch and recruiters drop before posting a role. Tal's own sign-up is one phone number; we should feel just as short.

**Goal:** a new candidate reaches the pitch recorder, and a new recruiter reaches "company created, verification started", in under 3 minutes each, with no field that isn't used later.

## 2. Users and roles

| Who | Arrives with | Leaves with |
|---|---|---|
| New candidate (e.g. Sameer Patel) | A user row, `onboardingStep = ROLE_SETUP` | A `CandidateProfile` in `DRAFT`, basics, skills, pay and notice filled; redirected to `/c/pitch` |
| New recruiter, new company (e.g. Fatima Khan) | A user row with a work email | A `Company` (FREE plan, `UNVERIFIED`), a `CompanyMember` as OWNER, a FREE `Subscription`, 5 unlocks granted; redirected to `/r/company/verify` |
| New recruiter, existing company domain | Email domain matches an existing company | A join request: `CompanyMember` created as `HIRING_MANAGER` without a seat, OWNER notified (beta: auto-approve if a seat is free; TBD (to confirm)) |
| Seeded users | `onboardingStep = DONE` | Never see onboarding |

## 3. User stories and acceptance criteria

**ON-1 Candidate basics.** As a new candidate I want to enter only what companies filter on, so that I can get to recording quickly.
- Given I am a candidate with `onboardingStep = ROLE_SETUP`, when I sign in, then I land on `/onboarding` step 1 of 3.
- Step 1 asks: first name and last name (prefilled from `fullName`), current title, role family, years of experience, city, country (India or UAE), open to (India, UAE, both).
- I cannot continue until required fields are valid; errors show under each field in the words of DESIGN_SYSTEM §8.
- A small line under the name fields reads `Companies see "Sameer P." until you accept a match.`

**ON-2 Candidate skills.** As a candidate I want to pick my skills with a level, so that I show up for the right roles.
- Step 2 offers a searchable skill picker from the `Skill` catalogue; I pick 1 to 8 skills and set level 1–5 for each (labels: 1 Learning, 2 Working, 3 Strong, 4 Advanced, 5 Expert) and years.
- Skills with an exam show `Exam available` next to them.
- Fewer than 1 skill: `Pick at least one skill so companies can find you.`

**ON-3 Candidate pay and availability.** As a candidate I want to state pay and notice once, so that I'm not shown roles that can't afford me.
- Step 3 asks: expected pay (currency defaults from country: INR per year in lakh, AED per month), notice period (Immediate, 15, 30, 45, 60, 90 days), work modes (Onsite, Hybrid, Remote; at least one).
- Helper: `Companies see a band (In-Band, Stretch or Out-of-Band), never this number, until you accept a match.`
- On `Finish`, `CandidateProfile` is created in `DRAFT`, `onboardingStep = DONE`, and I'm sent to `/c/pitch` with the toast `Profile saved. Next: your 60-second pitch.`

**ON-4 Recruiter company setup.** As a new recruiter I want to set up my company in one screen, so that I can start verification.
- Step 1 of 2 asks: company display name, legal name, country (India, UAE, Other), entity type (list depends on country), city, website, size band, my job title.
- The domain is read from my email and shown read-only: `Company domain: dunecrest.example (from your email)`.
- If another company already has that domain, I see `Northbridge Systems already uses northbridgesystems.example. Ask Kavya Reddy to add you, or request to join.` with a `Request to join` button.

**ON-5 Recruiter first role prompt.** As a recruiter I want to know the next two steps, so that I don't stall.
- Step 2 of 2 shows a three-item checklist: `Verify your company (about 5 minutes)`, `Post your first role`, `Swipe your deck`. Buttons: `Start verification` (accent) and `Do this later` (ghost).
- On finish: Company (FREE, UNVERIFIED, billingCurrency from country: IN→INR, AE→AED, Other→INR TBD (to confirm)), CompanyMember OWNER with seat, Subscription FREE, ledger `+5 MONTHLY_GRANT`, `onboardingStep = DONE`.

**ON-6 Resume where I left off.** Given I close the browser on step 2, when I sign in again, then I return to step 2 with step 1 values kept (saved on every `Continue`).

**ON-7 Skip is not allowed for required data**, but a candidate can `Save and finish later` on step 2 or 3, which keeps `onboardingStep = PROFILE` and sends them to `/c/home` with a banner `Finish your profile to record a pitch.`

## 4. Screens

### 4.1 `/onboarding` (candidate), 3 steps

- Layout: single column, max 480 px, progress text `Step 1 of 3 · About you` (overline) and a 3-segment bar (navy filled, stone-200 empty). Back link top-left from step 2.
- Step 1 `About you`, step 2 `Your skills`, step 3 `Pay and availability`.
- Primary button full width `Continue` / `Finish and record my pitch`.
- States:
  - Loading (saving): button spinner, fields disabled.
  - Error (server): inline banner at the top `We couldn't save that. Your answers are still here. Try again.`
  - Empty skill search: `No skill called "Rust" yet. Pick the closest one; you can add detail in your pitch.`

### 4.2 `/onboarding` (recruiter), 2 steps

- Step 1 `Your company`, step 2 `What happens next`.
- Entity type options: India → Private limited, LLP, DPIIT-recognised startup, MSME (Udyam), Indian subsidiary of a foreign company (MNC), Public limited. UAE → Mainland company, Free-zone company. Other → Foreign company.
- States: domain-taken banner (ON-4), free-mail guard (should not happen because signup blocks it, but if it does: `Company accounts need a work email.` and a `Sign out` button).

### 4.3 `/onboarding/join-requested`

`Request sent to Kavya Reddy at Northbridge Systems. You'll get access when she approves it.` plus `Sign out`.

## 5. Flow

```mermaid
flowchart TD
  L[Signed in] --> R{role?}
  R -->|CANDIDATE| S1[Step 1 About you] --> S2[Step 2 Skills] --> S3[Step 3 Pay and availability]
  S3 --> P[Create CandidateProfile DRAFT] --> PITCH[/c/pitch/]
  S2 -.save and finish later.-> H1[/c/home with banner/]
  R -->|RECRUITER| D{domain already used?}
  D -->|yes| J[Request to join] --> JR[/onboarding/join-requested/]
  D -->|no| C1[Step 1 Your company] --> C2[Step 2 What happens next]
  C2 --> CC[Create Company FREE UNVERIFIED + OWNER + 5 unlocks]
  CC -->|Start verification| V[/r/company/verify/]
  CC -->|Do this later| RH[/r/home/]
  R -->|ADMIN| A[/admin/]
```

## 6. Business rules

- Onboarding never asks for phone, LinkedIn or resume; those live in profile settings and are optional.
- Country drives currency and time zone everywhere: IN → INR, IST; AE → AED, GST (UTC+4).
- A recruiter's company country can differ from their own `User.country`.
- Free-mail list is shared with auth (AUTH_QUICK_LOGIN).

## 7. Core logic

```text
function nextOnboardingRoute(user):
  if user.role == ADMIN: return "/admin"
  if user.onboardingStep == DONE:
      return user.role == CANDIDATE ? "/c/home" : "/r/home"
  return "/onboarding"

function saveCandidateStep(user, step, input):
  validate input with schema[step]
  upsert draft into user.onboardingDraft (Json on User, or a CandidateProfile in DRAFT created at step 1)
  if step == 3:
      profile.visibility = DRAFT
      profile.profileStrength = computeStrength(profile)   # PRD_02 §7.1
      user.onboardingStep = DONE
      track("onboarding_completed", {role: CANDIDATE, durationSec})
      return "/c/pitch"
  user.onboardingStep = PROFILE
  return nextStep

function completeCompanySetup(user, input):
  domain = emailDomain(user.email)
  if domain in FREE_MAIL: error FREE_MAIL_DOMAIN
  existing = Company.find(domain)
  if existing: return {joinable: existing}
  transaction:
    company = Company.create({...input, domain, verificationStatus: UNVERIFIED, trustTier: NONE,
                              billingCurrency: currencyFor(input.country)})
    CompanyMember.create({company, user, memberRole: OWNER, hasSeat: true, title: input.title})
    Subscription.create({company, plan: FREE, currency: company.billingCurrency, period: currentMonth()})
    UnlockLedger.create({company, delta: +5, bucket: PLAN, reason: MONTHLY_GRANT, periodKey: monthKey(now())})
    user.onboardingStep = DONE
  track("company_created", {country, entityType})
```

## 8. Data

Writes: `User.onboardingStep`, `CandidateProfile`, `CandidateSkill`, `Company`, `CompanyMember`, `Subscription`, `UnlockLedger`. A draft can be stored on `CandidateProfile` itself (created at step 1 in `DRAFT`), so no extra table is needed.

## 9. API

| Method | Path | Body | Returns / errors |
|---|---|---|---|
| GET | `/api/onboarding` | none | `{ role, step, draft }` |
| POST | `/api/onboarding/candidate/:step` (1–3) | step schema | `{ nextStep \| redirectTo }`; 422 `VALIDATION` |
| POST | `/api/onboarding/company` | company schema | `201 { companyId, redirectTo }`; 409 `DOMAIN_TAKEN { companyName, ownerName }`; 422 `FREE_MAIL_DOMAIN` |
| POST | `/api/onboarding/company/join` | `{ companyId }` | `{ status: "REQUESTED" \| "JOINED" }` |
| GET | `/api/skills?q=` | none | `[{ id, name, hasExam }]` max 20 |

## 10. Edge cases

- User refreshes mid-step: values come back from the draft.
- User opens `/onboarding` after finishing: redirect to home.
- Candidate picks country UAE but pay in INR: allowed, but helper says `Most UAE roles pay in AED per month.`
- Expected pay 0 or absurd (over ₹5 crore a year or AED 200,000 a month): `Check this number. Pay is per year in lakh for INR, per month for AED.`
- Two browser tabs finishing company setup: the unique domain constraint makes the second return 409; show the join banner.
- Company country "Other": entity type fixed to Foreign company; currency INR with a note `Billing in INR for now. AED and USD billing for other countries is coming.` (TBD (to confirm)).

## 11. Analytics events

| Event | Props |
|---|---|
| `onboarding_started` | `role` |
| `onboarding_step_completed` | `role, step, durationSec` |
| `onboarding_saved_for_later` | `step` |
| `onboarding_completed` | `role, totalDurationSec` |
| `company_created` | `country, entityType, sizeBand` |
| `company_join_requested` | `companyId` |

## 12. Success metrics

- Candidate onboarding completion ≥ 80% of starts; median time ≤ 2 min.
- Recruiter onboarding completion ≥ 85%; ≥ 60% click `Start verification` straight away.
- Candidates who finish onboarding and submit a pitch within 24 h ≥ 50%.

## 13. Out of scope

Phone or email OTP, LinkedIn import, resume parsing, inviting teammates during onboarding (lives in `/r/team`), multi-company recruiters.

## 14. QA checklist

- [ ] Sameer (quick login) sees step 1; completing all 3 steps lands on `/c/pitch` with the toast.
- [ ] Validation messages appear for empty required fields and invalid pay.
- [ ] Refresh on step 2 keeps step 1 data.
- [ ] `Save and finish later` lands on `/c/home` with the banner.
- [ ] Fatima (quick login) creates Dunecrest Technologies: Company is UAE_FREE_ZONE, AED, FREE plan, 5 unlocks shown on `/r/home`.
- [ ] A new email `test@northbridgesystems.example` signing up as a company sees the domain-taken banner with Kavya's name.
- [ ] Seeded users never see `/onboarding`.
- [ ] Screenshots: each step at 375 px and 1280 px.

## 15. Open questions

- Should a recruiter who joins an existing domain need owner approval, or auto-join if a seat is free? Default for the beta: auto-join without a seat; owner can assign one. TBD (to confirm).
- Billing currency for companies outside India and the UAE: TBD (to confirm).
