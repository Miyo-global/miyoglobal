# PRD 05: Job posting (roles)

Version 1.0 · 10 Dec 2026 · Depends on: PRD_04 (gating), PRD_06 (deck uses role data), PRD_08 (plan limits)

## 1. Problem and goal

Job posts on portals are long, vague and copied. In MIYO a role is not an advert candidates browse and apply to; it is the **brief that drives the deck**: skills with levels, a pay band and a location are what the ranking reads. Candidates also see it as a role card when a company requests a match or in `Roles for you`. So it must be short, structured and honest about pay.

**Goal:** a recruiter can create a role in under 4 minutes, with structured fields the matching engine can use, a mandatory pay band, and clear limits by plan. Every role gets a MIYO requisition ref (`MG-####`) so a hire can flow into the MIYO ATS.

## 2. Users and roles

| Role | Can |
|---|---|
| Company OWNER / ADMIN | Create, edit, publish, pause, close, duplicate roles; assign a hiring manager |
| HIRING_MANAGER | Create drafts; edit roles assigned to them; publish only if they have a seat |
| Candidate | Sees role cards (published roles from VERIFIED companies) in `Roles for you` and on match requests |
| MIYO admin | View all roles; pause any role with a reason |

## 3. User stories and acceptance criteria

**JP-1 Create a role.** As a recruiter I want a form that only asks what matters.
- `/r/roles/new` is a single page in four sections: `Basics`, `Skills`, `Pay and location`, `Details`.
- Basics: title (≤ 70), role family, seniority, employment type (Full-time, Contract with months, Staffing assignment), openings (1–50), hiring manager (company members).
- Skills: pick 1–6 required skills with minimum level (1–5) and 0–4 nice-to-have skills. At least one required skill.
- Pay and location: currency (INR or AED; defaults to company billing currency), period (per year for INR, per month for AED by default, changeable), min and max (max ≥ min, max ≤ 2× min), city, country, work mode, maximum notice (Immediate to 90 days).
- Details: summary (≤ 280), up to 6 responsibilities, up to 6 must-haves, up to 4 nice-to-haves (each ≤ 120 chars, one line each), up to 2 async video questions (Growth and up; locked otherwise with `Async video questions are on Growth and Team.`).
- `Save draft` (secondary) is always allowed. `Publish role` (accent) checks gating.

**JP-2 Live preview.** While filling the form, a right-hand panel (desktop) or a `Preview` tab (mobile) shows the candidate-facing role card exactly as it will render, including the pay range and the trust badge.

**JP-3 Copy rules for roles.** The form warns (does not block) on phrases that make a role read badly: `rockstar`, `ninja`, `guru`, `work hard play hard`, `fast-paced environment`, `competitive salary`, `immediate joiners only` and on all-caps lines. Warning: `"Rockstar" puts off experienced people. Describe the work instead.`

**JP-4 Publish gating.**
- Company must be VERIFIED (PRD_04 §6.4). Otherwise the button is disabled with the reason.
- Open roles count must be below the plan limit (FREE 1, GROWTH 3, TEAM 10, ENTERPRISE unlimited). Otherwise: `Growth includes 3 open roles and you have 3. Close one, or move to Team for 10.` with links.
- BASIC tier: 1 open role.
- On publish: status `OPEN`, `publishedAt`, the role enters candidate `Roles for you` decks and the company deck becomes active.

**JP-5 Roles list.** `/r/roles` shows all roles with status chips, ref (mono), title, location, pay band, counts (In deck, Shortlisted, Requested, Matched, Hired), last activity, and row actions (`Open deck`, `Edit`, `Pause`, `Close`, `Duplicate`).

**JP-6 Role detail.** `/r/roles/[id]` shows the role card, the four counts as a small funnel, the hiring manager, async questions, share links created for this role, and the activity log (published, paused, edited fields).

**JP-7 Pause, close, fill.**
- Pause: leaves all decks; pending match requests stay valid. Resume returns it.
- Close: reason required (`Filled through MIYO`, `Filled elsewhere`, `Role cancelled`, `On hold`); pending requests are withdrawn (unlocks refunded, candidates notified); active matches get a system message `Northbridge closed this role: Filled through MIYO.` but chat stays open.
- A role auto-becomes `FILLED` when hires reach openings.

**JP-8 Edit a live role.** Changing skills, pay band, location or work mode on an OPEN role re-ranks the deck; a banner says `Saved. Your deck is re-ranked for the new pay band.` Lowering the pay band max below a pending request's candidate band shows a warning listing affected candidates.

**JP-9 Share link (Growth and up).** From a candidate card in the deck or shortlist, the recruiter can create an expiring share link (7 days) for a hiring manager without a login: `/share/[token]` shows the blind card, pitch, scores and pay band, plus `Shared by Kavya Reddy, Northbridge Systems · expires 17 Dec`. Links can be revoked. View count shown.

**JP-10 Ref numbers.** Ref is assigned on first save: `MG-` + 4-digit global sequence (seed starts at 0101, new ones continue from 0110). Shown in mono everywhere.

## 4. Screens

### 4.1 `/r/roles`
- Toolbar: search by title or ref, status filter chips (Open, Draft, Paused, Closed), `New role` (primary).
- Empty: `No roles yet. A role takes about 4 minutes and decides who appears in your deck.` + `Create a role`.
- Loading skeleton rows; error banner.
- Plan line under the title: `2 of 3 open roles on Growth`.

### 4.2 `/r/roles/new` and `/r/roles/[id]/edit`
- Two-column on desktop (form 640 px, preview 400 px sticky). Section headers h3 with a short helper line.
- Validation summary at top on failed publish, linking to fields.
- Unsaved-changes guard on navigation.

### 4.3 `/r/roles/[id]`
- Header: title (h1), ref, status chip, actions. Funnel counts in mono. Tabs: `Overview`, `Shortlist`, `Matches`, `Share links`, `Activity`.

### 4.4 `/share/[token]` (public)
- Minimal header (MIYO wordmark in Serif, no navigation), card + pitch + scores. Expired: `This link expired on 17 Dec 2026. Ask Kavya Reddy for a new one.` Revoked: same with `was turned off`.
- No contact details ever; `noindex`.

### 4.5 Candidate view of a role card
- Defined in DESIGN_SYSTEM §7.5 and PRD_06.

## 5. Flow

```mermaid
flowchart TD
  A[New role] --> B[Fill basics, skills, pay and location, details]
  B -->|Save draft| D[DRAFT]
  B -->|Publish| G{Company VERIFIED and under open-role limit?}
  G -->|no| D
  G -->|yes| O[OPEN: in decks]
  D -->|Publish later| G
  O -->|Pause| P[PAUSED] -->|Resume| G
  O -->|Close + reason| C[CLOSED: pending requests withdrawn]
  O -->|hires = openings| F[FILLED]
  O -->|edit pay or skills| O
```

## 6. Business rules

- Pay band is mandatory to publish. No "competitive" or hidden pay. Candidates see the exact range; companies see the candidate's band chip only.
- Max ≤ 2× min, to stop meaningless bands like ₹5–50 LPA.
- INR amounts are entered in lakh per annum (`24` → ₹24,00,000) or rupees per month; AED in dirhams per month. Stored in minor units.
- A role belongs to one company and one hiring manager; changing the hiring manager notifies both.
- Draft roles can be previewed in the deck (blind, no requests) even before verification (PRD_04 §6.4).
- Admin pause reason is shown to the company and cannot be undone by them.

## 7. Core logic

```text
function publishRole(user, role):
  company = role.company
  require member(user, company) and (memberRole in [OWNER, ADMIN] or (memberRole == HIRING_MANAGER and hasSeat))
  if company.verificationStatus != VERIFIED: error COMPANY_NOT_VERIFIED
  errors = validateForPublish(role)        # required fields, ≥1 required skill, pay band rules
  if errors: error VALIDATION(errors)
  limit = company.trustTier == BASIC ? 1 : plan(company).openRoles
  openCount = count(Role where companyId and status == OPEN)
  if limit != -1 and openCount >= limit: error OPEN_ROLE_LIMIT({limit, plan})
  role.status = OPEN; role.publishedAt = role.publishedAt ?? now()
  invalidate deck cache for role
  track("role_published", {roleFamily, seniority, payCurrency, country})

function closeRole(user, role, reason):
  role.status = CLOSED; role.closedAt = now(); role.closeReason = reason
  for m in Match where roleId and status == REQUESTED:
     m.status = CLOSED; m.closedReason = ROLE_CLOSED; refundUnlock(m); notify candidate
  for m in Match where roleId and status == ACTIVE:
     postSystemMessage(m, company.displayName + " closed this role: " + reason + ".")
  track("role_closed", {reason, daysOpen})

function nextRef():
  n = increment Setting("role_ref_seq")      # atomic in a transaction
  return "MG-" + pad(n, 4)

function payToMinor(amount, currency, unit):
  if currency == INR and unit == LPA: return round(amount * 100000 * 100)   # lakh -> rupees -> paise
  if currency == INR and unit == MONTH: return round(amount * 100)
  if currency == AED: return round(amount * 100)
```

## 8. Data

`Role`, `RoleSkill`, `ShareLink`, `Setting(role_ref_seq)`, `PipelineEvent` (role activity can reuse `AuditLog` with `targetType = ROLE`), `Notification`.

## 9. API

| Method | Path | Notes |
|---|---|---|
| GET | `/api/roles?status=&q=` | Company's roles with counts |
| POST | `/api/roles` | Create DRAFT; returns `{ id, ref }` |
| GET | `/api/roles/:id` | Detail + counts |
| PATCH | `/api/roles/:id` | Partial update; re-ranks if OPEN |
| POST | `/api/roles/:id/publish` | 403 `COMPANY_NOT_VERIFIED`; 409 `OPEN_ROLE_LIMIT`; 422 `VALIDATION` |
| POST | `/api/roles/:id/pause` / `/resume` | |
| POST | `/api/roles/:id/close` | `{ reason }` |
| POST | `/api/roles/:id/duplicate` | New DRAFT copy, title + " (copy)" |
| POST | `/api/roles/:id/share-links` | `{ candidateId }`; 403 `PLAN_FEATURE` on FREE |
| DELETE | `/api/share-links/:id` | Revoke |
| GET | `/api/share/:token` | Public, blind payload; 410 `LINK_EXPIRED` |
| GET | `/api/role-cards/:id` | Candidate-facing payload |
| POST | `/api/admin/roles/:id/pause` | `{ reason }` |

## 10. Edge cases

- Recruiter downgrades plan with more open roles than the new limit: at period end, the newest roles beyond the limit are paused with a notification (PRD_08).
- Pay band in AED for an India-located role: allowed (UAE company hiring remote in India) with a note on the card `Paid in AED`.
- Role closed while a Select request is active for it: Select request is cancelled; fee refund rule per PRD_07.
- Duplicate titles: allowed; ref distinguishes.
- Very long single bullet: truncated at 120 chars with counter.
- Share link opened after the candidate paused or deleted the profile: `This candidate is no longer visible.`

## 11. Analytics events

`role_created {roleFamily}`, `role_saved_draft`, `role_published`, `role_publish_blocked {reason}`, `role_edited {fields, wasOpen}`, `role_paused`, `role_resumed`, `role_closed {reason, daysOpen}`, `role_filled`, `role_copy_warning_shown {phrase}`, `share_link_created`, `share_link_viewed {viewCount}`, `share_link_revoked`.

## 12. Success metrics

- Median time to publish a role ≤ 4 minutes.
- 100% of OPEN roles have a pay band (enforced) and ≥ 2 required skills on average.
- ≥ 50% of OPEN roles get at least one match request within 7 days.
- Share links: ≥ 30% of Growth companies create one in their first month.

## 13. Out of scope

Public job board, candidate-side job search and apply (decision TBD (to confirm), see knowledge base), job description AI generation, multi-location roles, approval workflow for publishing, job board syndication.

## 14. QA checklist

- [ ] Kavya creating a 4th open role is blocked with the exact Growth message.
- [ ] Sneha publishing MG-0105 while MG-0104 is open is blocked (FREE limit 1).
- [ ] Rahul (manual review) cannot publish; reason tooltip shows.
- [ ] Create, save draft, publish a new role as Omar (Team plan): ref `MG-0110`, appears in `/r/roles` and in matching candidates' `Roles for you`.
- [ ] Pay band max > 2× min shows the validation error.
- [ ] Copy warning for "rockstar" appears and does not block.
- [ ] Closing MG-0104 withdraws M2, refunds one unlock (Kesari shows 2 remaining), Ananya gets a notification. (Run on a fresh seed after other Kesari tests, or in its own test with `db:reset`.)
- [ ] Share link from the MG-0101 deck opens in a logged-out context, shows blind data only, and expires after +8 days on the demo clock.
- [ ] Screenshots: roles list (empty and filled), new role form with preview, role detail, share page, expired share page.

## 15. Open questions

- Should candidates be able to browse and express interest in roles beyond the swipe deck (Tal's jobs page)? Decision TBD (to confirm). This build has `Roles for you` as a deck only.
- Max-to-min pay ratio of 2×: TBD (to confirm).
