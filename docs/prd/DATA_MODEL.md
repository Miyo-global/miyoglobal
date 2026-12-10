# DATA_MODEL.md: Beta MIYO Global

Version 1.0 · 10 Dec 2026

The source of truth for entities and fields. PRDs reference these names. Claude turns this into `prisma/schema.prisma`. Conventions:

- `id` is a `cuid()` string. Every table has `createdAt` and `updatedAt` unless noted.
- Enum-like fields are `String` in Prisma with the allowed values listed here, a TS union in `src/lib/types.ts`, and Zod validation.
- Money: `Int` minor units (paise for INR, fils for AED) + `currency` (`INR` | `AED`).
- Timestamps in UTC.
- `Json` = Prisma Json column (or String + parse helper on SQLite, see TECH_STACK §1).

## 1. ER diagram

```mermaid
erDiagram
  User ||--o| CandidateProfile : "has (if CANDIDATE)"
  User ||--o{ CompanyMember : "belongs to (if RECRUITER)"
  Company ||--o{ CompanyMember : has
  CandidateProfile ||--o{ CandidateSkill : has
  Skill ||--o{ CandidateSkill : "used in"
  CandidateProfile ||--o{ Experience : has
  CandidateProfile ||--o{ Certificate : has
  CandidateProfile ||--o{ Pitch : records
  CandidateProfile ||--o{ Assessment : takes
  Assessment ||--o{ AssessmentItem : contains
  Skill ||--o{ QuestionBankItem : "questions for"
  Company ||--o{ VerificationCase : submits
  VerificationCase ||--o{ VerificationCheck : runs
  Company ||--o{ Role : posts
  Role ||--o{ RoleSkill : requires
  Skill ||--o{ RoleSkill : "required by"
  Role ||--o{ Swipe : "swiped in"
  CandidateProfile ||--o{ Swipe : "swiped on / swipes"
  Role ||--o{ Match : produces
  CandidateProfile ||--o{ Match : in
  Match ||--o{ Message : has
  Match ||--o{ Interview : schedules
  Match ||--o{ PipelineEvent : logs
  Company ||--o{ SelectRequest : orders
  Role ||--o| SelectRequest : "managed search for"
  SelectRequest ||--o{ SelectCandidate : shortlists
  CandidateProfile ||--o{ SelectCandidate : "picked in"
  Plan ||--o{ Subscription : "priced by"
  Company ||--o| Subscription : has
  Company ||--o{ UnlockLedger : "spends / earns"
  Company ||--o{ Payment : pays
  Payment ||--o| Invoice : "billed by"
  Role ||--o{ ShareLink : shares
  User ||--o{ Notification : receives
  User ||--o{ Event : emits
  User ||--o{ AuditLog : performs
  CandidateProfile ||--o{ BlockedCompany : blocks
  Match ||--o{ OutboundWebhook : "on hire"
```

## 2. Entities

### Identity

**User**
| Field | Type | Notes |
|---|---|---|
| email | String unique | Lower-cased |
| fullName | String | |
| role | `CANDIDATE` \| `RECRUITER` \| `ADMIN` | |
| status | `ACTIVE` \| `SUSPENDED` | |
| onboardingStep | `NONE` \| `ROLE_SETUP` \| `PROFILE` \| `DONE` | See PRD_01 |
| country | `IN` \| `AE` | Drives time zone and currency display |
| seedKey | String? unique | Stable key from SEED_DATA, used by tests |
| lastLoginAt | DateTime? | |

**Setting** (key-value, no timestamps): `key` String PK, `value` String. Keys: `demo_clock_offset_hours`, `select_fee_inr`, `select_fee_aed`, `inr_per_aed` (22.7), `role_ref_seq` (seeded at 109 so the next role is MG-0110), `invoice_seq_in`, `invoice_seq_ae`.

### Candidate

**CandidateProfile**
| Field | Type | Notes |
|---|---|---|
| userId | String unique → User | |
| firstName, lastName | String | `lastName` never leaves the server before a match |
| headline | String | Max 90 chars, e.g. "Frontend lead who ships design systems" |
| currentTitle | String | Shown on card |
| roleFamily | String | `ENGINEERING` \| `DATA` \| `DESIGN` \| `PRODUCT` \| `QA` \| `DEVOPS` \| `HEALTHCARE` \| `OPERATIONS` \| `LANGUAGE` \| `OTHER` |
| yearsExperience | Int | |
| city | String | |
| country | `IN` \| `AE` | |
| openToCountries | Json (string[]) | e.g. `["IN","AE"]` |
| workModes | Json (string[]) | `ONSITE` \| `HYBRID` \| `REMOTE` |
| noticePeriodDays | Int | 0 = immediate |
| expectedPayMinor | Int | |
| expectedPayCurrency | `INR` \| `AED` | |
| expectedPayPeriod | `YEAR` \| `MONTH` | INR usually YEAR, AED usually MONTH |
| employerDisplay | String? | What the card shows instead of employer names, e.g. "Fintech, 200 people" |
| whatIBring | String? | Max 400 chars |
| projectProud | String? | Max 400 chars |
| myJourney | String? | Max 600 chars |
| phone, linkedinUrl | String? | Revealed only after match |
| resumeKey | String? | Storage key; download only after match |
| visibility | `DRAFT` \| `IN_REVIEW` \| `PUBLISHED` \| `PAUSED` | |
| profileStrength | Int 0–100 | Computed, PRD_02 |
| publishedAt | DateTime? | |
| lastActiveAt | DateTime | Ranking freshness |
| autoReveal | Boolean, default true | Instant match when a company requests a role the candidate marked Interested (PRD_06) |
| nextPitchAllowedAt | DateTime? | Set 24 h after a rejected pitch (PRD_02) |

**Skill** (catalogue): `name` unique, `slug`, `category`, `hasExam` Boolean.

**CandidateSkill**: `candidateId`, `skillId`, `level` Int 1–5, `years` Int, `verifiedBy` `NONE` \| `EXAM` \| `DESK` \| `CERT`, `verifiedAt` DateTime?, `examScore` Int?. Unique (`candidateId`, `skillId`).

**Experience**: `candidateId`, `kind` `JOB` \| `EDUCATION`, `org` (hidden before match), `orgDescriptor` (shown, e.g. "SaaS company, Hyderabad"), `title`, `startDate`, `endDate?`, `summary` (max 280).

**Certificate**: `candidateId`, `name`, `issuer`, `issuedOn`, `fileKey?`, `status` `PENDING` \| `VERIFIED` \| `REJECTED`, `reviewedById?`, `reviewNote?`.

**Pitch**: `candidateId`, `version` Int, `status` `DRAFT` \| `SUBMITTED` \| `CHANGES_REQUESTED` \| `APPROVED` \| `REJECTED` \| `PUBLISHED` \| `ARCHIVED`, `videoKey`, `posterKey`, `durationSec`, `prompts` Json (`[{ key, label, startSec, endSec }]`), `transcript` String, `captionsVtt` String, `pullQuote` String (one sentence shown on card), `autoChecks` Json (`{ lengthOk, audioOk, faceDetected, profanity }`), `reviewNote?`, `reviewedById?`, `submittedAt?`, `reviewedAt?`, `publishedAt?`. Only one `PUBLISHED` per candidate.

**BlockedCompany**: `candidateId`, `companyId`. Unique pair. Blocked companies never see the candidate.

### Assessments

**Assessment**: `candidateId`, `type` `EXAM` \| `INTERVIEW`, `skillId?` (EXAM), `targetRoleTitle?` (INTERVIEW), `status` `NOT_STARTED` \| `IN_PROGRESS` \| `SUBMITTED` \| `SCORED` \| `FLAGGED` \| `HUMAN_REVIEW` \| `EXPIRED` \| `ABANDONED`, `startedAt?`, `deadlineAt?`, `submittedAt?`, `scoredAt?`, `score` Int?, `verdict` `STRONG` \| `SOLID` \| `MIXED` \| `NEEDS_WORK` ?, `rubric` Json?, `integrity` Json (`{ tabSwitches, pastes, fullscreenExits, flags: string[] }`), `aiProvider` String, `humanReviewRequested` Boolean, `reviewedById?`, `reviewNote?`, `published` Boolean (candidate chose to show it), `expiresAt?`, `retakeAvailableAt?`.

**AssessmentItem**: `assessmentId`, `order`, `kind` `MCQ` \| `SHORT_TASK` \| `VIDEO_QUESTION` \| `FOLLOW_UP`, `prompt`, `options` Json?, `correctIndex` Int? (never sent to client), `response` String?, `responseVideoKey?`, `transcript?`, `itemScore` Int?, `feedback?`, `timeSpentSec` Int?.

**QuestionBankItem**: `skillId?`, `roleFamily?`, `kind`, `prompt`, `options` Json?, `correctIndex?`, `difficulty` 1–3, `rubricHints` Json?.

### Company

**Company**: `legalName`, `displayName`, `slug` unique, `country` `IN` \| `AE` \| `OTHER`, `entityType` `PRIVATE_LTD` \| `LLP` \| `STARTUP_DPIIT` \| `MSME` \| `MNC_SUBSIDIARY` \| `PUBLIC_LTD` \| `UAE_MAINLAND` \| `UAE_FREE_ZONE` \| `FOREIGN`, `website`, `domain`, `city`, `sizeBand` (`1-10` … `1000+`), `about` (max 500), `logoMonogram` (2 letters), `verificationStatus` `UNVERIFIED` \| `PENDING` \| `MANUAL_REVIEW` \| `VERIFIED` \| `REJECTED`, `trustTier` `NONE` \| `BASIC` \| `VERIFIED` \| `TRUSTED`, `trustScore` Int, `reliabilityScore` Int? (null until 3 matches), `billingCurrency` `INR` \| `AED`, `billingName`, `billingAddress`, `taxId?` (GSTIN or TRN).

**CompanyMember**: `companyId`, `userId`, `title`, `memberRole` `OWNER` \| `ADMIN` \| `HIRING_MANAGER`, `hasSeat` Boolean. Unique (`companyId`, `userId`).

**VerificationCase**: `companyId`, `submittedById`, `status` `PENDING` \| `AUTO_PASSED` \| `MANUAL_REVIEW` \| `APPROVED` \| `REJECTED` \| `INFO_REQUESTED`, `inputs` Json (`gstin, cin, llpin, pan, dpiitNumber, udyamNumber, tradeLicenceNumber, licenceAuthority, duns, parentCompanyName, parentDuns, linkedinUrl`), `score` Int, `tierComputed`, `tierFinal?`, `redFlags` Json (string codes), `adminNote?`, `infoRequest?`, `decidedById?`, `submittedAt`, `decidedAt?`.

**VerificationCheck**: `caseId`, `kind` `EMAIL_DOMAIN` \| `DNS` \| `GSTIN` \| `MCA` \| `PAN` \| `DPIIT` \| `UDYAM` \| `LINKEDIN` \| `TRADE_LICENCE` \| `DUNS` \| `MNC_PARENT`, `result` `PASS` \| `FAIL` \| `NOT_FOUND` \| `SKIPPED` \| `ERROR`, `points` Int, `detail` Json (what the registry returned, e.g. legal name, status), `checkedAt`.

### Roles and matching

**Role**: `companyId`, `createdById`, `hiringManagerId` (User), `ref` String unique (`MG-0001` sequence), `title`, `roleFamily`, `seniority` `JUNIOR` \| `MID` \| `SENIOR` \| `LEAD` \| `PRINCIPAL`, `employmentType` `FULL_TIME` \| `CONTRACT` \| `STAFFING_ASSIGNMENT`, `contractMonths?`, `city`, `country`, `workMode`, `payMinMinor`, `payMaxMinor`, `payCurrency`, `payPeriod`, `noticeMaxDays`, `openings` Int, `summary` (max 280), `responsibilities` Json (string[] ≤ 6), `mustHaves` Json (string[] ≤ 6), `niceToHaves` Json (string[] ≤ 4), `asyncQuestions` Json (string[] ≤ 2), `status` `DRAFT` \| `OPEN` \| `PAUSED` \| `CLOSED` \| `FILLED`, `hires` Int (default 0), `publishedAt?`, `closedAt?`, `closeReason?`.

**RoleSkill**: `roleId`, `skillId`, `required` Boolean, `minLevel` Int 1–5.

**Swipe**: `side` `COMPANY` \| `CANDIDATE`, `roleId`, `candidateId`, `actorUserId`, `action` `PASS` \| `SHORTLIST` \| `REQUEST` (company) or `NOT_FOR_ME` \| `INTERESTED` (candidate), `fitScore` Int (snapshot). Unique (`side`, `roleId`, `candidateId`); a new swipe updates the row (undo / change of mind).

**Match**: `roleId`, `companyId`, `candidateId`, `requestedById`, `note?` (≤ 280, the recruiter's request note), `requestSnapshot` Json (role pay band and title at request time), `source` `DECK` \| `SELECT`, `status` `REQUESTED` \| `ACTIVE` \| `DECLINED` \| `EXPIRED` \| `CLOSED` \| `HIRED`, `expiredReason?` `CANDIDATE_NO_RESPONSE` \| `COMPANY_NO_REPLY`, `stage` `NEW` \| `CHATTING` \| `INTERVIEW_SCHEDULED` \| `INTERVIEWED` \| `OFFER` \| `HIRED` \| `CLOSED`, `fitScore` Int, `requestedAt`, `respondBy`, `acceptedAt?`, `declinedAt?`, `declineReason?`, `companyReplyBy?`, `companyFirstReplyAt?`, `closedAt?`, `closedReason?` `NOT_A_FIT` \| `CANDIDATE_WITHDREW` \| `ROLE_CLOSED` \| `NO_RESPONSE` \| `OTHER`, `unlockLedgerId?`. Unique (`roleId`, `candidateId`).

**Message**: `matchId`, `senderUserId?` (null for system), `kind` `TEXT` \| `SYSTEM` \| `VIDEO_QUESTION` \| `VIDEO_ANSWER` \| `INTERVIEW_PROPOSAL` \| `INTERVIEW_CONFIRMED`, `body`, `videoKey?`, `meta` Json?, `readAt?`.

**Interview**: `matchId`, `proposedById`, `slots` Json (ISO strings, 1–3), `chosenSlot?`, `durationMin` (30/45/60), `mode` `VIDEO` \| `PHONE` \| `ONSITE`, `locationOrLink`, `status` `PROPOSED` \| `CONFIRMED` \| `DONE` \| `CANCELLED` \| `NO_SHOW`, `feedback?`, `rating?` 1–5.

**PipelineEvent**: `matchId`, `fromStage?`, `toStage`, `byUserId?`, `note?`.

**MatchNote** (company-private): `matchId`, `authorId`, `body` (≤ 1,000).

**ShareLink**: `token` unique (32 chars, URL-safe), `roleId`, `candidateId`, `createdById`, `expiresAt` (default 7 days), `viewCount`, `revokedAt?`.

### Managed shortlist (MIYO Select)

**SelectRequest**: `companyId`, `roleId`, `requestedById`, `status` `AWAITING_PAYMENT` \| `SUBMITTED` \| `IN_PROGRESS` \| `SHORTLIST_READY` \| `CLOSED` \| `CANCELLED`, `brief` Json (`mustHaves, dealBreakers, idealBackground, interviewAvailability: string[], hiringManagerNotes`), `assignedAdminId?`, `dueAt` (submitted + 7 days), `feeMinor`, `feeCurrency`, `paymentId?`, `shortlistSharedAt?`, `closedAt?`, `outcome?` `HIRED` \| `NO_HIRE` \| `CANCELLED`, `stats` Json (`scored, contacted, interested, screened`).

**SelectCandidate**: `requestId`, `candidateId`, `rank`, `score` Int, `whyPicked` (max 300), `strengths` Json (string[] ≤ 3), `worthAsking` Json (string[] ≤ 3), `candidateConfirmedAt?` (desk confirmed interest), `decision` `PENDING` \| `INTERVIEW` \| `PASS`, `passReason?`, `decidedAt?`, `matchId?`.

### Money

**Plan**: `code` `FREE` \| `GROWTH` \| `TEAM` \| `ENTERPRISE` unique, `name`, `priceInrMinor`, `priceAedMinor`, `unlocksPerMonth` Int (−1 = custom), `openRoles` (−1 = unlimited), `seats`, `features` Json (flags: `asyncQuestions, shareLinks, analytics, atsSync, sso`), `isActive`.

**Subscription**: `companyId` unique, `planId`, `status` `ACTIVE` \| `PAST_DUE` \| `CANCELLED`, `currency`, `currentPeriodStart`, `currentPeriodEnd`, `pendingPlanId?` (downgrade at period end), `cancelAtPeriodEnd` Boolean.

**UnlockLedger**: `companyId`, `delta` Int (+ grant, − spend), `bucket` `PLAN` \| `PURCHASED`, `reason` `MONTHLY_GRANT` \| `PLAN_CHANGE_GRANT` \| `MATCH_REQUEST` \| `PURCHASE` \| `REFUND` \| `ADMIN_ADJUST`, `periodKey` (`YYYY-MM`), `matchId?`, `paymentId?`, `note?`, `byUserId?`.

**CheckoutSession**: `companyId`, `purpose` `SUBSCRIPTION` \| `EXTRA_UNLOCKS` \| `SELECT_FEE`, `payload` Json (planCode or quantity or selectRequestId), `amountMinor`, `taxMinor`, `totalMinor`, `currency`, `status` `OPEN` \| `COMPLETED` \| `EXPIRED`, `expiresAt` (+30 min).

**Payment**: `companyId`, `checkoutSessionId`, `purpose`, `amountMinor`, `taxMinor`, `totalMinor`, `currency`, `method` `CARD` \| `UPI` \| `BANK_TRANSFER`, `methodLast4OrHandle`, `status` `PENDING` \| `SUCCEEDED` \| `FAILED` \| `REFUNDED`, `failureReason?`, `providerRef`, `paidAt?`.

**Invoice**: `paymentId` unique, `number` unique (`MIYO-IN-2026-00001` for INR, `MIYO-AE-2026-00001` for AED), `taxType` `GST` \| `VAT`, `taxRateBp` (1800 or 500), `billedTo` Json, `lines` Json, `issuedAt`. Rendered as an HTML invoice page with print CSS (`/r/billing/invoices/[number]`); no PDF library needed.

### Platform

**Notification**: `userId`, `kind` (e.g. `MATCH_REQUESTED`, `MATCH_ACCEPTED`, `REPLY_DUE_SOON`, `PITCH_REVIEWED`, `VERIFICATION_DECIDED`, `SELECT_SHORTLIST_READY`, `PAYMENT_SUCCEEDED`), `title`, `body`, `href`, `readAt?`.

**Report**: `reporterUserId`, `targetType` `COMPANY` \| `CANDIDATE` \| `MESSAGE`, `targetId`, `reason` `SPAM` \| `FAKE_COMPANY` \| `INAPPROPRIATE` \| `OTHER`, `details?`, `status` `OPEN` \| `ACTIONED` \| `DISMISSED`, `handledById?`.

**Event** (analytics, append-only, no updatedAt): `name`, `userId?`, `companyId?`, `role?`, `props` Json, `createdAt`. Event names listed in each PRD.

**AuditLog** (append-only): `actorUserId`, `action` (e.g. `verification.approve`, `pitch.reject`, `user.suspend`, `ledger.adjust`, `clock.advance`), `targetType`, `targetId`, `before` Json?, `after` Json?, `createdAt`.

**OutboundWebhook**: `matchId`, `target` `MIYO_ATS`, `payload` Json, `signature`, `timestamp`, `status` `MOCK_SENT` \| `SENT` \| `FAILED`, `responseCode?`.

## 3. Derived values (computed in services, not stored unless noted)

| Value | Where | Rule |
|---|---|---|
| Unlocks remaining | `billing.ts` | PRD_06 §7.3 |
| Fit score | `matching.ts` | PRD_06 §7.1; snapshot stored on Swipe and Match |
| Pay band | `lib/payband.ts` | PRD_06 §7.2 |
| Reliability score | `matching.ts`, stored on Company nightly-lazily | `round(100 × repliedWithin48h / matchesAccepted)` over the last 90 days; null below 3 accepted matches (shown as `New`) |
| Trust score and tier | `verification.ts` | PRD_04 §7 |
| Profile strength | `candidate.ts` | PRD_02 §7.1 |

## 4. Indexes

`Swipe(side, roleId)`, `Swipe(candidateId)`, `Match(companyId, status)`, `Match(candidateId, status)`, `Match(respondBy)`, `Match(companyReplyBy)`, `Role(companyId, status)`, `CandidateProfile(visibility, country, roleFamily)`, `UnlockLedger(companyId, periodKey)`, `Event(name, createdAt)`, `Notification(userId, readAt)`.
