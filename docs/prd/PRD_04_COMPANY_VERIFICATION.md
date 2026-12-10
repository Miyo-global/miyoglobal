# PRD 04: Company verification (GST, startups, MNCs, UAE) and the admin review queue

Version 1.0 · 10 Dec 2026 · Depends on: PRD_01, TECH_STACK §4 (verification adapter), SEED_DATA §5

## 1. Problem and goal

Candidates record a video and wait for a company to request a match. If fake recruiters, consultancies posing as employers, or struck-off companies get in, candidates get spammed and stop trusting the product. Tal promises "the hiring manager's verified inbox" but doesn't say how. MIYO will show its working: documented checks against Indian and UAE registries, a points score, a **trust tier** badge, and a human review queue for anything odd.

**Goal:** a recruiter can verify their company in about 5 minutes with numbers they already know (GSTIN, CIN, trade licence). Clean companies pass automatically; anything with a red flag goes to a MIYO reviewer who decides within one working day. All external checks are mocked.

## 2. Users and roles

| Role | Can |
|---|---|
| Company OWNER or ADMIN member | Submit and resubmit verification, answer info requests, see results |
| HIRING_MANAGER member | See status only |
| MIYO admin | Work the queue: approve (with tier), reject (with reason), request info, re-run checks, override tier, revoke verification |
| Candidate | Sees the trust tier badge and Reliability score on match requests and role cards |

## 3. User stories and acceptance criteria

**CV-1 Start verification.** As an owner I want to know what I'll need before I start. `/r/company/verify` intro lists the numbers by company type (table in §6.1) and says `About 5 minutes. We check these against public registries. Nothing is shown to candidates except your tier badge.`

**CV-2 Enter registration details.** The form shows only the fields relevant to my country and entity type (§6.1). Each number field validates format client- and server-side with a specific message, e.g. `A GSTIN has 15 characters: 2-digit state code, 10-character PAN, 3 more. You entered 14.`

**CV-3 Automatic checks with visible progress.** On `Run checks`, I see each check as a row that moves from `Checking…` to a result (`Found · Active`, `Not found`, `Name doesn't match`, `Skipped`) with points earned, within ~5 s total (mock latency 600 ms each, run in parallel, rows resolve one by one).

**CV-4 Outcome.**
- Score ≥ 40 and no red flags → `AUTO_PASSED`: company `VERIFIED`, tier by score (§6.3), banner `Verified. Your Trusted badge is live on every role.`
- Any red flag, or score < 40 → `MANUAL_REVIEW`: banner per DESIGN_SYSTEM §8.3 (manual review), naming the reason in plain words.
- I can still draft roles and preview the blind deck while in review (§6.4).

**CV-5 Info requested.** If an admin requests info, I see their message and a form to update numbers or upload a document (PDF/JPG/PNG ≤ 5 MB, e.g. GST certificate or trade licence). Resubmitting re-runs checks and returns the case to the queue.

**CV-6 Rejected.** I see the reason and `Write to beta@miyoglobal.com if you think this is wrong.` I can resubmit once after 7 days (TBD (to confirm)).

**CV-7 Admin queue.** As a MIYO reviewer I want one list of cases waiting, oldest first, with the red flag visible, so I can clear it fast.
- `/admin/verification` table: company, country, entity type, submitted (relative + absolute IST), score, computed tier, red flags (chips), assigned to, status. Filters: status, country, flag. Default filter `MANUAL_REVIEW + INFO_REQUESTED`.
- Case page: inputs side-by-side with registry results (entered legal name vs registry legal name, highlighted differences), checks list with points, uploaded documents, company members, any reports against the company, history (audit log).
- Actions: `Approve as Basic / Verified / Trusted` (default = computed tier), `Request info` (message required), `Reject` (reason from list + note), `Re-run checks`. Each action writes an audit log row and notifies the owner.

**CV-8 Revoke.** An admin can revoke verification of a verified company (e.g. after reports). Effect: roles paused, pending match requests withdrawn (candidates notified `Halvorsen Health's request was withdrawn.`), unlocks spent on withdrawn requests refunded.

**CV-9 Badge everywhere.** Trust tier badge shows on: candidate role cards, match requests, chat header, recruiter header, admin tables. Tooltip text: `Trusted: GSTIN, MCA and PAN checked on 3 Dec 2026.` (lists passed checks).

## 4. Screens

### 4.1 `/r/company/verify`
- Step A `What you'll need` (intro, CV-1).
- Step B `Registration details`: dynamic form. Fields in mono uppercase with format hints. `Run checks` (accent).
- Step C `Checks`: list of check rows (icon, name, result text, points in mono), running total `Score 70 of 100`, outcome panel.
- States: running (rows show spinners), all-not-found (`We couldn't find any of these numbers. Check them, or upload your GST certificate for a manual review.` + upload), adapter error (`The GST lookup didn't respond. We'll retry in a minute, or send your case for manual review now.`).

### 4.2 `/r/company` (company profile)
- Display name, about (≤ 500), website, city, size, logo monogram, verification card (status chip, tier badge, score, last checked date, `View checks`, `Update details`), Reliability score with explainer.
- Banners by status: UNVERIFIED (`Verify your company to publish roles and request matches.`), MANUAL_REVIEW, INFO_REQUESTED (with the admin's message), REJECTED.

### 4.3 `/admin/verification` and `/admin/verification/[caseId]`
- As CV-7. Empty queue: `No companies waiting. Last case cleared 2 h ago by Yusuf Rahman.`

## 5. Flow

```mermaid
flowchart TD
  A[Owner opens verify] --> B[Enter numbers for country + entity type]
  B --> C[Run mocked checks in parallel]
  C --> D[Score + red flags]
  D -->|score >= 40, no flags| E[AUTO_PASSED: VERIFIED, tier by score]
  D -->|flag or score < 40| F[MANUAL_REVIEW queue]
  F --> G{Admin}
  G -->|approve + tier| E
  G -->|request info| H[INFO_REQUESTED] --> I[Owner updates / uploads] --> C
  G -->|reject| J[REJECTED, resubmit after 7 days]
  E -->|reports or admin revoke| K[Revoked: roles paused, requests withdrawn, unlocks refunded]
```

## 6. Business rules

### 6.1 Fields by company type

| Country / entity type | Required | Optional (each adds points) |
|---|---|---|
| India, Private limited / Public limited | GSTIN, CIN | PAN, LinkedIn page |
| India, LLP | GSTIN, LLPIN | PAN, LinkedIn |
| India, DPIIT-recognised startup | GSTIN or CIN (at least one), DPIIT number | PAN, LinkedIn, Udyam |
| India, MSME | GSTIN, Udyam number | PAN, CIN, LinkedIn |
| India, Indian subsidiary of a foreign company (MNC) | GSTIN, CIN, parent company name | Parent D-U-N-S, PAN, LinkedIn |
| UAE, Mainland | Trade licence number + issuing authority (Dubai DET, Abu Dhabi ADDED, Sharjah SEDD, RAK DED, Ajman DED, UAQ DED, Fujairah) | D-U-N-S, LinkedIn, TRN (VAT) |
| UAE, Free zone | Licence number + free-zone authority (DMCC, JAFZA, DIFC, ADGM, RAK DAO, RAKEZ, Sharjah SAIF, Dubai Silicon Oasis, other) | D-U-N-S, LinkedIn |
| Other, Foreign company | Registry number + country | D-U-N-S, LinkedIn |

Format rules (Zod, uppercase, trimmed):
- GSTIN `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$`, state code 01–38.
- PAN `^[A-Z]{5}[0-9]{4}[A-Z]$`, 4th character `C` for companies (warn, don't block, if not C).
- CIN `^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$`. LLPIN `^[A-Z]{3}-[0-9]{4}$`.
- Udyam `^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$`. DPIIT `^DIPP[0-9]{3,6}$`. D-U-N-S `^[0-9]{9}$`.
- Trade licence: 4–20 characters, letters, digits and hyphens.

### 6.2 Points (from the knowledge base proposal)

| Check | India | UAE / foreign |
|---|---|---|
| Work email domain (not free mail, matches company domain) | Required, 0 pts | Required, 0 pts |
| Website / DNS (domain exists, older than 90 days) | +10 | +10 |
| GSTIN active, legal name matches | +25 | n/a |
| MCA CIN/LLPIN active | +25 | n/a |
| PAN matches GSTIN and MCA | +10 | n/a |
| DPIIT recognition | +10 | n/a |
| Udyam registration | +10 | n/a |
| LinkedIn company page (exists, employee count > 10, domain matches) | +10 | +15 |
| Trade licence / registry active | n/a | +35 |
| D-U-N-S found and name matches | n/a | +25 |
| MNC parent link (parent found via D-U-N-S, or CIN shows foreign subsidiary) | +15 | +15 |

Score is capped at 100.

### 6.3 Tiers

| Tier | Score | Gets |
|---|---|---|
| NONE | not verified | Draft roles, blind deck preview on drafts, billing pages. No published roles, no match requests |
| BASIC | 0–39 (only via admin approval) | Publish 1 role; up to 2 match requests a month regardless of plan (TBD (to confirm)); no badge shown to candidates beyond `Basic` outline |
| VERIFIED | 40–74 | Full plan features, navy Verified badge |
| TRUSTED | 75–100 | Gold Trusted badge, +5 ranking boost in candidate `Roles for you`, eligible for MIYO Select priority |

### 6.4 What each status allows

| Status | Draft roles | Publish roles | Preview deck (blind, no requests) | Request matches |
|---|---|---|---|---|
| UNVERIFIED | yes | no | yes, on drafts | no |
| PENDING / MANUAL_REVIEW / INFO_REQUESTED | yes | no | yes | no |
| VERIFIED | yes | yes (plan limit) | yes | yes (plan unlocks, BASIC cap) |
| REJECTED | yes | no | no | no |

### 6.5 Red flags (send to manual review)

`GSTIN_CANCELLED`, `GSTIN_SUSPENDED`, `COMPANY_STRUCK_OFF`, `COMPANY_DORMANT`, `NAME_MISMATCH` (registry legal name vs entered legal name), `PAN_MISMATCH`, `DOMAIN_TOO_NEW` (< 90 days), `LICENCE_EXPIRED`, `REPORTED_BY_CANDIDATES` (≥ 2 open reports), `ALL_NOT_FOUND`.

## 7. Core logic

```text
function normaliseName(n):
  n = upper(n); n = replace(n, "PVT", "PRIVATE"); n = replace(n, "LTD", "LIMITED")
  n = replace(n, "L.L.C", "LLC"); remove punctuation; collapse spaces
  return n

function namesMatch(a, b):
  ta, tb = tokens(normaliseName(a)), tokens(normaliseName(b))
  return jaccard(ta, tb) >= 0.85

async function runVerification(company, inputs, submittedBy):
  validate inputs against schemaFor(company.country, company.entityType)
  case = VerificationCase.create(status: PENDING, inputs, submittedById)
  checks = planChecks(company.country, company.entityType, inputs)   # list of {kind, fn}
  results = await Promise.all(checks.map(run))                       # adapter calls, mock 600 ms each
  flags = []
  for r in results:
     if r.kind == GSTIN and r.found:
        if r.status in [CANCELLED, SUSPENDED]: flags += "GSTIN_" + r.status; r.points = 0
        elif not namesMatch(r.legalName, company.legalName): flags += NAME_MISMATCH; r.result = FAIL; r.points = 0
     if r.kind == MCA and r.status in [STRIKE_OFF, DORMANT]: flags += COMPANY_STRUCK_OFF or COMPANY_DORMANT; r.points = 0
     if r.kind == PAN and r.pan != panFromGstin(inputs.gstin): flags += PAN_MISMATCH; r.points = 0
     if r.kind == DNS and r.domainAgeDays < 90: flags += DOMAIN_TOO_NEW; r.points = 0
     if r.kind == TRADE_LICENCE and r.expiresOn < today(): flags += LICENCE_EXPIRED; r.points = 0
  if all(r.result in [NOT_FOUND, SKIPPED] for r in registry checks): flags += ALL_NOT_FOUND
  if count(open reports about company) >= 2: flags += REPORTED_BY_CANDIDATES
  score = min(100, sum(r.points))
  tier = tierFor(score)       # <40 BASIC, 40-74 VERIFIED, >=75 TRUSTED
  save checks, case.score = score, case.tierComputed = tier, case.redFlags = flags
  if flags.empty and score >= 40:
     case.status = AUTO_PASSED; company.verificationStatus = VERIFIED
     company.trustTier = tier; company.trustScore = score
     notify owner VERIFICATION_DECIDED
  else:
     case.status = MANUAL_REVIEW; company.verificationStatus = MANUAL_REVIEW
     notify admins
  track("verification_submitted", {country, entityType, score, flags})
  return case

function adminDecide(admin, case, action, tier?, message?):
  switch action:
    APPROVE: case.status = APPROVED; case.tierFinal = tier ?? case.tierComputed
             company.verificationStatus = VERIFIED; company.trustTier = case.tierFinal; company.trustScore = case.score
    REQUEST_INFO: require message; case.status = INFO_REQUESTED; company.verificationStatus = MANUAL_REVIEW
    REJECT: require message; case.status = REJECTED; company.verificationStatus = REJECTED
             pause company OPEN roles
  case.decidedById = admin.id; case.decidedAt = now(); case.adminNote = message
  audit("verification." + lower(action), case); notify owner

function revoke(admin, company, reason):
  company.verificationStatus = REJECTED; company.trustTier = NONE
  for role in company.roles where status == OPEN: role.status = PAUSED
  for m in Match where companyId and status == REQUESTED:
     m.status = CLOSED; m.closedReason = OTHER; refundUnlock(m)   # PRD_06 §7.3
     notify candidate "{company} withdrew its request."
  audit("verification.revoke", company, reason)
```

## 8. Data

`Company` (status, tier, score), `VerificationCase`, `VerificationCheck`, `Report`, `AuditLog`, `Notification`. Uploaded documents at `verification/<caseId>/<filename>`; visible to the owner and admins only.

## 9. API

| Method | Path | Notes |
|---|---|---|
| GET | `/api/company/verification` | Current case with checks |
| GET | `/api/company/verification/requirements?country=&entityType=` | Field list for the form |
| POST | `/api/company/verification` | `{ inputs }` → runs checks; 422 `VALIDATION`; 409 `CASE_OPEN` if a case is already in review; 423 `RESUBMIT_LOCKED { availableAt }` |
| POST | `/api/company/verification/:caseId/documents` | Multipart, ≤ 5 MB |
| POST | `/api/company/verification/:caseId/respond` | `{ inputs?, message? }` for INFO_REQUESTED |
| GET | `/api/admin/verification?status=&country=&flag=` | Queue |
| GET | `/api/admin/verification/:caseId` | Detail |
| POST | `/api/admin/verification/:caseId/decide` | `{ action: "APPROVE" \| "REQUEST_INFO" \| "REJECT", tier?, message? }` |
| POST | `/api/admin/verification/:caseId/rerun` | |
| POST | `/api/admin/companies/:id/revoke` | `{ reason }` |

## 10. Edge cases

- Same GSTIN used by two companies: second submission gets red flag `DUPLICATE_GSTIN` (add to list) and goes to manual review.
- A consultancy verifying with its own GSTIN but posting roles for clients: allowed only with `employmentType = STAFFING_ASSIGNMENT` disclosed on roles; flagged for admin attention if entity name contains "consult", "staffing", "placement" (soft flag, does not block) TBD (to confirm).
- Registry adapter timeout: that check returns `ERROR`, 0 points; if any required check errors, the case goes to manual review with flag `CHECK_ERROR`.
- Owner changes legal name after verification: triggers re-verification of the name checks; status stays VERIFIED until the result.
- Company with Indian GSTIN but country set to UAE: form follows the country selected; admin sees a soft note.

## 11. Analytics events

`verification_started {country, entityType}`, `verification_submitted {score, tier, flags}`, `verification_check_result {kind, result}`, `verification_auto_passed {tier}`, `verification_manual_review {flags}`, `verification_decided {action, tier, hoursInQueue}`, `verification_info_responded`, `verification_revoked`.

## 12. Success metrics

- ≥ 70% of submitting companies auto-pass.
- Median manual review ≤ 8 working hours; 95th percentile ≤ 24.
- Candidate reports of fake or misleading companies ≤ 1 per 100 match requests.
- Owner completes the form in ≤ 5 minutes (median).

## 13. Out of scope

Real registry or KYB API calls, director KYC, bank account verification, DNS TXT record challenge, automatic LinkedIn scraping, periodic re-checks.

## 14. QA checklist

- [ ] Fatima completes onboarding, enters `RAKDAO-0072291` (RAK DAO) and D-U-N-S left empty → score 45 (DNS 10 + licence 35) → AUTO_PASSED, VERIFIED tier.
- [ ] Entering GSTIN `27AAACX0000X1Z5` on a new test company → `GSTIN_CANCELLED` → manual review banner.
- [ ] Format error for a 14-character GSTIN shows the exact message.
- [ ] Rahul sees the manual review banner mentioning the name mismatch; cannot publish MG-0109 (button disabled with reason).
- [ ] Divya opens the Halvorsen case, sees entered vs registry name highlighted, approves as Verified → Rahul's banner clears, MG-0109 can be published.
- [ ] Request info path: owner sees message, uploads a PDF, case returns to queue.
- [ ] Revoke Kesari (in a throwaway test) → M2 withdrawn, Ananya notified, Kesari ledger shows a REFUND row.
- [ ] Badges render on role card, match request and chat header with correct tooltip.
- [ ] Screenshots: verify intro, form (India and UAE variants), checks running, checks result, admin queue, admin case page.

## 15. Open questions

- Tier thresholds and points are a proposal from the knowledge base. TBD (to confirm).
- BASIC tier monthly cap (2 requests): TBD (to confirm).
- Resubmission lock after rejection (7 days): TBD (to confirm).
- KYB vendor for live checks: TBD (to confirm).
