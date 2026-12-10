# PRD 06: Swipe deck and matching (both sides), with the 5 free match requests rule

Version 1.0 · 10 Dec 2026 · Depends on: PRD_02, PRD_03, PRD_04, PRD_05, PRD_08 (billing), DESIGN_SYSTEM §7.4, 7.5, 7.11

## 1. Problem and goal

Recruiters spend hours opening CVs that were never a fit; candidates send applications into silence. Tal fixes the first half with rich cards and direct contact. We keep the card and the directness, and add two things from MIYO's staffing experience: **blind first** (no names until both sides agree) and **a cost on asking** (one unlock per match request) so requests are deliberate.

How it works in one paragraph: a company opens the deck for one of its roles and sees blind candidate cards ranked by fit. Watching, passing and shortlisting are free and unlimited. **Requesting a match costs one unlock**; every company gets **5 free unlocks a month** on the Free Trial (more on paid plans). The candidate gets the request with the company, role, exact pay range and trust badge, and has **48 hours** to accept. On accept, names and contact details are revealed and the company has **48 hours to send a first message**, or the match expires and its public Reliability score drops. Candidates can also swipe a deck of **Roles for you** and mark roles `Interested`; if that company then requests them, the match opens at once.

**Goal:** a recruiter can go from an open role to a sent match request in under 2 minutes; a candidate can answer a request in one tap; the unlock count is always correct.

## 2. Users and roles

| Role | Can |
|---|---|
| Recruiter with a seat (OWNER, ADMIN, HIRING_MANAGER with seat) | Open decks for their company's roles, pass, shortlist, request matches, filter, undo |
| Recruiter without a seat | View shortlist and matches read-only |
| Candidate (PUBLISHED or PAUSED) | Swipe `Roles for you` (PUBLISHED only), accept or decline match requests, set auto-reveal preference |
| MIYO admin | View any deck read-only (for support), adjust unlock ledger with a note |

## 3. User stories and acceptance criteria

### Company side

**SW-1 Open a deck.** From `/r/roles` or `/r/home`, `Open deck` on an OPEN role (or a DRAFT role in preview mode) goes to `/r/deck/[roleId]`. The header shows role title, ref, `Unlocks: 4 left this month` (mono, links to billing), filter button, and deck position `12 candidates`.

**SW-2 Card content.** Each card follows DESIGN_SYSTEM §7.4: video (captions on), fit score with "why" line, blind name, title, city, pull quote, pay-band chip, notice, years, up to 3 verified skill badges, best published score chip, and an `Interested in this role` tag (gold outline) if the candidate marked the role Interested.

**SW-3 Pass and shortlist.** Pass (`←` or drag left) and Shortlist (`→` or drag right) are free and unlimited. A toast offers `Undo` for 10 s for the last action only. Shortlisted candidates appear in `/r/shortlist?role=` where a request can be sent later.

**SW-4 Request match.** `Request match` (accent, or `Enter`) opens a confirm sheet: `Request a match with Ananya R.? This uses 1 of your 4 remaining unlocks. She has 48 hours to accept.` with an optional 280-character note (`Why this role might interest her`), `Send request` (accent) and `Cancel`. On send: unlock spent, match `REQUESTED`, card leaves the deck, toast `Request sent to Ananya R. She has until 12 Dec, 14:20 IST.`

**SW-5 Instant match.** If the candidate had marked this role `Interested` and has auto-reveal on, the confirm sheet says `Ananya R. already said she's interested. Requesting opens the chat right away.`; on send the match goes straight to `ACTIVE` and the recruiter lands in the chat.

**SW-6 Out of unlocks.** With 0 unlocks, `Request match` opens the paywall sheet instead: `You've used all 5 free unlocks for December. Buy one for ₹350 or move to Growth for 50 a month.` Options: `Buy 1 unlock · ₹413 incl. GST`, `Buy 5 unlocks · ₹2,065 incl. GST`, `See plans`. After a successful purchase (PRD_08) the user returns to the same card with the confirm sheet open.

**SW-7 Not allowed to request.** If the company is not VERIFIED, the button is disabled with `Verify your company to request matches.` and the deck shows a top banner. If the recruiter has no seat: `Ask Kavya Reddy for a seat to request matches.` BASIC tier over its monthly cap: `Basic companies can send 2 requests a month. Complete verification to send more.`

**SW-8 Filters.** Filter sheet: minimum fit (0, 50, 60, 70, 80), pay band (In-Band, Stretch, Out-of-Band; default In-Band + Stretch), verified skills only, max notice, city (multi), has AI interview score, show `Passed` candidates again, show `Shortlisted`. Filters persist per role in local storage and show as chips above the deck with `Clear`.

**SW-9 Empty and end of deck.** End of deck: `You've seen every published candidate who fits Senior React Developer. Widen the pay band or add a city to see more.` with `Edit role` and `Clear filters`. No published candidates at all: `No published candidates match this role yet. New pitches are reviewed every day.`

**SW-10 Full profile.** `i` or tapping the name opens `/r/candidates/[candidateId]?role=` (blind view, PRD_02 §6) with the same three actions at the bottom.

### Candidate side

**SW-11 Match request.** A request appears in `Action needed` on `/c/home`, in `/c/matches` under `Requests`, and as a notification. The request card shows company display name, trust badge, Reliability (`92%` or `New`), role title, exact pay range, city and mode, the recruiter's note, and the timer chip. Buttons: `Accept and share my details` (accent) and `Decline` (secondary, optional reason: Pay too low, Location, Not the right role, Not looking now, Other). Accept confirm: `Northbridge Systems will see your full name, email, phone and LinkedIn.`

**SW-12 Roles for you.** `/c/roles` is a role-card deck (DESIGN_SYSTEM §7.5): OPEN roles from VERIFIED companies that fit me, ranked. Actions `Not for me` (← / drag left) and `Interested` (→ / drag right). Free and unlimited. Interested roles list at `/c/roles/interested`. Setting `Reveal me automatically when a company I marked Interested requests a match` (default on) in `/c/settings`.

**SW-13 Candidate empty deck.** `No new roles fit your profile today. Adding a verified skill or opening up to more cities widens this.`

## 4. Screens

### 4.1 `/r/deck/[roleId]`
- Desktop: deck centred (420 px), right rail 320 px with `Role summary`, `Today` stats (viewed, shortlisted, requested), keyboard shortcuts. Mobile: deck full width, actions fixed at bottom, safe-area padding.
- States: loading (skeleton card), empty (SW-9), error (`We couldn't load candidates. Try again.`), preview mode for DRAFT roles (banner `Preview: publish this role and verify your company to request matches.`, request disabled), paywall sheet, confirm sheet, not-verified banner.
- Video autoplay muted with captions when the card becomes top; tap to unmute.

### 4.2 `/r/shortlist`
- Table or grid of shortlisted candidates per role (filter by role), columns: candidate (blind), fit, pay band, notice, shortlisted by, date, actions (`Request match`, `Remove`, `Share link`).
- Empty: `Nothing shortlisted for this role. Swipe right in the deck to keep someone here.`

### 4.3 `/r/candidates/[id]`
- Blind full profile with video, transcript, blocks, scores, `Worth asking` (auto: required skills not verified, notice above role max, Stretch pay), and actions.

### 4.4 `/c/matches`
- Tabs: `Requests` (pending, with timers), `Active` (matches with chat link), `Past` (declined, expired, closed, hired).
- Empty Requests: `No requests right now. Companies see your pitch before your name.`

### 4.5 `/c/roles`
- Deck with role cards; header `Roles for you · 8`.

## 5. Flow

```mermaid
sequenceDiagram
  participant R as Recruiter
  participant S as Server
  participant C as Candidate
  R->>S: Open deck (roleId)
  S-->>R: Ranked blind cards
  R->>S: Pass / Shortlist (free)
  R->>S: Request match
  S->>S: Check verified, seat and unlocks, then spend 1 unlock
  alt candidate marked Interested + auto-reveal
    S-->>R: Match ACTIVE, open chat
    S-->>C: "Northbridge requested you. Chat is open."
  else
    S-->>C: Match request, 48 h timer
    alt accepts within 48 h
      C->>S: Accept
      S-->>R: Identity revealed, reply within 48 h
      alt company replies within 48 h
        S->>S: Reliability +
      else no reply
        S->>S: EXPIRED (COMPANY_NO_REPLY), Reliability -
      end
    else declines
      C->>S: Decline with reason, no refund
    else no response in 48 h
      S->>S: EXPIRED (CANDIDATE_NO_RESPONSE), refund 1 unlock
    end
  end
```

## 6. Business rules

1. Unlimited swiping, passing and shortlisting for companies; unlimited `Interested` / `Not for me` for candidates.
2. One unlock per match request. FREE gets 5 a month; GROWTH 50; TEAM 250; ENTERPRISE custom. Plan unlocks reset on the 1st of each month (UTC; shown as IST/GST) and don't roll over. Purchased unlocks don't expire (TBD (to confirm)). Spend plan unlocks first, then purchased.
3. Refund the unlock when: the candidate doesn't respond in 48 h; the company closes the role or is revoked while the request is pending. **No refund** when the candidate declines or the company withdraws its own pending request.
4. One match per (role, candidate), ever. A declined or expired candidate doesn't reappear in that role's deck.
5. Candidate respond window 48 h; company first-reply window 48 h after accept. Timers are on the demo clock.
6. Reliability = share of accepted matches where the company sent a first message within 48 h, last 90 days; `New` below 3 accepted matches. Shown to candidates on requests and role cards.
7. Blind until `ACTIVE`. The blind serializer (PRD_02 §6) is used for every company-facing payload before that.
8. A candidate can have at most 10 pending requests at once (TBD (to confirm)); further requests are queued for the company with `Ananya R. has a lot of requests right now. We'll send yours when she has room.`. Default for the beta: no cap, record the count.
9. Companies never see candidates who blocked them, and candidates never see roles from blocked companies.

## 7. Core logic

### 7.1 Fit score (0–100, used both ways)

```text
function fitScore(candidate, role):
  # Skills: 45
  req = role.skills where required; nice = role.skills where not required
  reqPts = 0
  for rs in req:
     cs = candidate.skill(rs.skillId)
     if not cs: s = 0
     elif cs.level >= rs.minLevel: s = 1
     elif cs.level == rs.minLevel - 1: s = 0.5
     else: s = 0.2
     if cs and cs.verifiedBy == NONE: s *= 0.8
     reqPts += s
  skills = 40 * reqPts / len(req) + 5 * (count(nice where candidate has skill) / max(1, len(nice)))

  # Assessment: 20
  rel = published, unexpired scores: exams on role skills + interview
  assess = rel.empty ? 8 : 0.2 * max(rel.score)

  # Pay: 15
  band = payBand(candidate, role)              # §7.2
  pay = {IN_BAND: 15, STRETCH: 7, OUT_OF_BAND: 0}[band]

  # Location and mode: 12
  if candidate.city == role.city: loc = 12
  elif candidate.country == role.country and role.workMode != ONSITE and role.workMode in candidate.workModes: loc = 9
  elif candidate.country == role.country: loc = 6
  elif role.country in candidate.openToCountries or role.workMode == REMOTE: loc = 4
  else: loc = 0

  # Notice: 8
  if candidate.noticePeriodDays <= role.noticeMaxDays: notice = 8
  elif candidate.noticePeriodDays <= role.noticeMaxDays + 30: notice = 3
  else: notice = 0

  total = round(skills + assess + pay + loc + notice)
  why = top 3 of [
     ("{skill} verified", if a required skill is verified),
     ("In budget", band == IN_BAND), ("Slightly above budget", band == STRETCH),
     (candidate.city, loc == 12), ("Open to " + role.country, loc == 4),
     ("Joins in {n} days" or "Can join now", notice == 8),
     ("Interview {score}", assess >= 16)
  ] ordered by component points
  return {total, why, band}
```

### 7.2 Pay band

```text
function payBand(candidate, role):
  exp = toRoleUnits(candidate.expectedPay, candidate.currency, candidate.period, role.payCurrency, role.payPeriod)
     # convert currency with Setting inr_per_aed (default 22.7); convert period: YEAR = 12 x MONTH
  if exp <= role.payMax: return IN_BAND           # below min is still In-Band
  if exp <= role.payMax * 1.15: return STRETCH
  return OUT_OF_BAND
```

Example: MG-0101 is ₹24–32 LPA. Ananya ₹28 → In-Band. Zoya ₹34 → Stretch (≤ 36.8). Arnav ₹38 → Out-of-Band.

### 7.3 Unlock ledger

```text
function unlockBalance(company, at = now()):
  period = monthKey(at)
  ensureMonthlyGrant(company, period)          # inserts MONTHLY_GRANT for the plan if missing (lazy reset)
  planLeft = sum(UnlockLedger.delta where companyId and bucket == PLAN and periodKey == period)
  purchased = sum(UnlockLedger.delta where companyId and bucket == PURCHASED)      # all time
  return {planLeft: max(0, planLeft), purchased: max(0, purchased), total: planLeft + purchased,
          planAllowance: plan(company).unlocksPerMonth, period}

function spendUnlock(company, matchId):          # inside the same DB transaction as match creation
  b = unlockBalance(company)
  if b.total <= 0: throw UNLOCKS_EXHAUSTED
  bucket = b.planLeft > 0 ? PLAN : PURCHASED
  return UnlockLedger.create({companyId, delta: -1, bucket, reason: MATCH_REQUEST, periodKey: b.period, matchId})

function refundUnlock(match):
  spend = UnlockLedger.find(match.unlockLedgerId)
  if not spend or already refunded(match): return
  UnlockLedger.create({companyId, delta: +1, bucket: spend.bucket, reason: REFUND,
                       periodKey: spend.periodKey, matchId: match.id})
  # a refund into a past month's PLAN bucket is not usable (by design); refund into current period instead:
  if spend.bucket == PLAN and spend.periodKey != monthKey(now()): set periodKey = monthKey(now())
```

Concurrency: request creation and `spendUnlock` run in one transaction; on Postgres use `SELECT ... FOR UPDATE` on the company row; on SQLite transactions are serialised. Two fast clicks must never spend two unlocks for one match (unique `(roleId, candidateId)` on Match backs this up).

### 7.4 Deck ranking (company side)

```text
function buildDeck(company, role, filters, cursor):
  expireDueRecords()
  pool = CandidateProfile where visibility == PUBLISHED
         and id not in BlockedCompany(companyId)
         and id not in Match(roleId).candidateId
         and (filters.showPassed or id not in Swipe(side COMPANY, roleId, action PASS))
         and (filters.showShortlisted or id not in Swipe(side COMPANY, roleId, action SHORTLIST))
         and countryCompatible(candidate, role)     # same country, or role.country in openToCountries, or role REMOTE
  scored = for c in pool: f = fitScore(c, role)
  apply filters: f.total >= filters.minFit; f.band in filters.bands; verifiedOnly; notice; city; hasInterview
  rank = f.total
       + (candidate INTERESTED in role ? 10 : 0)
       + (c.lastActiveAt within 7 days ? 3 : 0)
       + (c.publishedAt within 14 days ? 2 : 0)
  order by rank desc, then stableHash(role.id + c.id)
  page of 10 after cursor; each item includes fitScore, why, band, blind profile, interestedTag
  track("deck_loaded", {roleId, poolSize: len(pool), afterFilters})
```

### 7.5 Candidate "Roles for you" ranking

```text
function buildRoleDeck(candidate):
  roles = Role where status == OPEN and company.verificationStatus == VERIFIED
          and company not blocked by candidate
          and no Match(role, candidate) and no candidate Swipe(role)
          and countryCompatible(candidate, role)
  rank = fitScore(candidate, role).total
       + (company.trustTier == TRUSTED ? 5 : 0)
       + clamp((company.reliabilityScore ?? 80) - 80, -10, 10) / 2
  return top 20 by rank
```

### 7.6 Request, respond, expire

```text
function requestMatch(user, roleId, candidateId, note):
  role, company = load; require seat(user, company)
  if company.verificationStatus != VERIFIED: error COMPANY_NOT_VERIFIED
  if company.trustTier == BASIC and requestsThisMonth(company) >= 2: error BASIC_TIER_CAP
  if role.status != OPEN: error ROLE_NOT_OPEN
  if candidate.visibility not in [PUBLISHED, PAUSED] or blocked: error CANDIDATE_UNAVAILABLE
  if Match.exists(roleId, candidateId): error ALREADY_REQUESTED
  transaction:
     match = Match.create({status: REQUESTED, source: DECK, requestedAt: now(), respondBy: now()+48h,
                           fitScore: fitScore(candidate, role).total, note})
     ledger = spendUnlock(company, match.id); match.unlockLedgerId = ledger.id
     Swipe.upsert(side COMPANY, roleId, candidateId, action REQUEST)
     if Swipe.exists(side CANDIDATE, roleId, candidateId, action INTERESTED) and candidate.autoReveal:
        activate(match)                                         # instant match
  notify candidate MATCH_REQUESTED (or MATCH_ACTIVE for instant)
  track("match_requested", {roleId, fitScore, instant, unlockBucket: ledger.bucket})

function respond(candidate, matchId, decision, reason?):
  expireDueRecords()
  m = Match where id and candidateId == candidate.id and status == REQUESTED
  if not m: error MATCH_NOT_PENDING      # includes expired
  if decision == ACCEPT: activate(m)
  else: m.status = DECLINED; m.declinedAt = now(); m.declineReason = reason; notify company
  track("match_responded", {decision, hoursToRespond, reason})

function activate(m):
  m.status = ACTIVE; m.stage = NEW; m.acceptedAt = now(); m.companyReplyBy = now() + 48h
  postSystemMessage(m, "Match made on {date}. {company} replies by {companyReplyBy}.")
  notify company MATCH_ACCEPTED with full name

function expireDueRecords():                  # called lazily at the top of deck, matches, chat, billing reads
  for m in Match where status == REQUESTED and respondBy < now():
     m.status = EXPIRED; m.expiredReason = CANDIDATE_NO_RESPONSE; refundUnlock(m); notify company
  for m in Match where status == ACTIVE and companyFirstReplyAt is null and companyReplyBy < now():
     m.status = EXPIRED; m.expiredReason = COMPANY_NO_REPLY
     postSystemMessage(m, "This match expired because {company} didn't reply within 48 hours.")
     recomputeReliability(m.companyId); notify candidate
  # reminders (idempotent via Notification kind + matchId)
  for m in REQUESTED where respondBy - now() < 12h: notify candidate REPLY_DUE_SOON once
  for m in ACTIVE without company reply where companyReplyBy - now() < 12h: notify company REPLY_DUE_SOON once

function recomputeReliability(companyId):
  accepted = Match where companyId and acceptedAt within 90 days
  if len(accepted) < 3: company.reliabilityScore = null; return
  ok = count(m in accepted where companyFirstReplyAt and companyFirstReplyAt <= m.companyReplyBy)
  company.reliabilityScore = round(100 * ok / len(accepted))
```

Recording the first company reply: when any company member sends the first `TEXT`, `VIDEO_QUESTION` or `INTERVIEW_PROPOSAL` message in an ACTIVE match, set `companyFirstReplyAt` and move `stage` to `CHATTING` (PRD_07).

## 8. Data

`Swipe`, `Match`, `UnlockLedger`, `Company.reliabilityScore`, `CandidateProfile.autoReveal` (Boolean, default true; add to DATA_MODEL), `Notification`, `Event`.

## 9. API

| Method | Path | Notes |
|---|---|---|
| GET | `/api/deck/:roleId?cursor=&filters=` | Ranked blind cards (10) + `unlocks` |
| POST | `/api/deck/:roleId/swipe` | `{ candidateId, action: "PASS" \| "SHORTLIST" }` |
| POST | `/api/deck/:roleId/undo` | Undo last pass/shortlist within 10 s |
| POST | `/api/matches` | `{ roleId, candidateId, note? }` → 201 `{ match, unlocks }`; 402 `UNLOCKS_EXHAUSTED`; 403 `COMPANY_NOT_VERIFIED` \| `NO_SEAT` \| `BASIC_TIER_CAP`; 409 `ALREADY_REQUESTED`; 410 `CANDIDATE_UNAVAILABLE` |
| DELETE | `/api/matches/:id` | Company withdraws a pending request (no refund) |
| GET | `/api/shortlist?roleId=` | |
| GET | `/api/billing/unlocks` | `{ planLeft, purchased, total, planAllowance, period, resetsAt }` |
| GET | `/api/candidate/role-deck` | Role cards |
| POST | `/api/candidate/role-deck/swipe` | `{ roleId, action: "INTERESTED" \| "NOT_FOR_ME" }` |
| GET | `/api/candidate/matches?tab=requests\|active\|past` | |
| POST | `/api/candidate/matches/:id/respond` | `{ decision: "ACCEPT" \| "DECLINE", reason? }`; 409 `MATCH_NOT_PENDING` |
| PATCH | `/api/candidate/settings` | `{ autoReveal }` |
| POST | `/api/admin/companies/:id/ledger` | `{ delta, bucket, note }` (PRD_08) |

## 10. Edge cases

- Double-click on `Send request`: button disables on first click; server uniqueness prevents a second match and second spend.
- Unlocks reach 0 in another tab: server returns 402; the UI opens the paywall instead of failing silently.
- Candidate accepts at 47:59 and the clock passes 48:00 during the request: server time of receipt decides; if `respondBy` passed, return `MATCH_NOT_PENDING` with `This request expired at 14:20 IST.`
- Candidate pauses profile with pending requests: still able to respond. Candidate deletes account: pending requests expire with refund.
- Company changes role pay band after a request: the request card shows the band at the time of request (stored on match meta) and the new one with `Updated`.
- Month rollover while the deck is open: next unlock read triggers `ensureMonthlyGrant`; header updates.
- Plan downgrade mid-month: current month's remaining plan unlocks are kept until month end; next grant uses the new plan (PRD_08).
- Deck pool exhausted while filters hide many: end message suggests clearing filters and shows how many are hidden (`7 hidden by your filters`).

## 11. Analytics events

`deck_loaded {roleId, poolSize, afterFilters}`, `deck_card_viewed {roleId, candidateId, position, fitScore}`, `deck_video_played {secondsWatched}`, `deck_swipe {action, fitScore, band}`, `deck_undo`, `deck_filter_changed {filters}`, `deck_end_reached`, `paywall_shown {trigger: "deck"}`, `match_requested {fitScore, instant, unlockBucket}`, `match_withdrawn`, `match_responded {decision, hoursToRespond, reason}`, `match_expired {reason}`, `unlock_refunded {reason}`, `role_deck_swipe {action, fitScore}`, `reliability_changed {from, to}`.

## 12. Success metrics

- Request acceptance rate ≥ 45%.
- Median candidate response time ≤ 12 h; expired-without-response ≤ 15%.
- Company first reply within 48 h ≥ 90% (Reliability median ≥ 90%).
- Free Trial → paid conversion: ≥ 10% of companies that use all 5 free unlocks buy unlocks or upgrade within 14 days.
- Average fit score of requested candidates ≥ 75 (ranking puts the right people first).

## 13. Out of scope

Super-likes or priority requests, candidate-initiated cold messages to companies, ML ranking, video-question screening before a request, bulk requests, "boost" purchases for candidates (candidates never pay).

## 14. QA checklist

- [ ] Kavya opens MG-0101 deck: Ananya and Karthik absent (existing matches), Deepika absent (passed), Harini shows `Interested in this role` and ranks first, Arnav hidden by the default band filter (Out-of-Band) and visible after enabling Out-of-Band.
- [ ] Pay chips: Zoya Stretch, Harini In-Band, Arnav Out-of-Band.
- [ ] Keyboard: ← passes, → shortlists, Enter opens confirm; undo works within 10 s.
- [ ] Sneha (1 unlock) requests Zoya on MG-0104 → unlocks 0 → requesting Harini opens the paywall; buying 1 unlock with card 4242 returns to Harini's card with the confirm sheet open; request succeeds; ledger rows correct (`GET /api/billing/unlocks`).
- [ ] Ananya accepts M2 → Sneha sees full name `Ananya Rao` and email in the match; before acceptance the API showed only `Ananya R.`.
- [ ] Kavya requests Harini on MG-0101 (Harini is seeded as Interested, auto-reveal on) → match is ACTIVE at once and Kavya lands in the chat.
- [ ] Demo clock +49 h: a fresh pending request expires and the unlock is refunded; M3 expires as COMPANY_NO_REPLY and Kesari's reliability updates.
- [ ] Double-clicking `Send request` creates one match and one ledger row.
- [ ] Candidate `Roles for you` shows only OPEN roles of VERIFIED companies (no Halvorsen roles).
- [ ] Unverified company deck shows preview banner and disabled request.
- [ ] Unit tests (Vitest): `fitScore`, `payBand` (examples above), `unlockBalance`, `spendUnlock` order, `refundUnlock` rules, `recomputeReliability`.
- [ ] Screenshots: deck (desktop + mobile), card with each chip state, confirm sheet, paywall sheet, end of deck, candidate request card, candidate roles deck.

## 15. Open questions

- Do purchased unlocks expire? Default: no. TBD (to confirm).
- Refund on decline? Default: no (the candidate saw it and said no). TBD (to confirm).
- Pending request cap per candidate: TBD (to confirm).
- Currency conversion rate source (fixed 22.7 INR per AED in the beta): TBD (to confirm).
