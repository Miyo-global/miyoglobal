# PRD 07: Matches, chat with the hiring manager, the hire pipeline, and MIYO Select (managed shortlist)

Version 1.0 · 10 Dec 2026 · Depends on: PRD_06, PRD_08 (Select fee checkout, admin desk), DESIGN_SYSTEM §7.9, 7.10

## 1. Problem and goal

Once both sides say yes, most hiring tools fall apart: email threads, lost interview slots, no record of where a candidate stands, and candidates ghosted after the first call. Tal's answer is direct chat with the person who hires, plus **Tal Select**, where Tal's own team runs the search, speaks to candidates and hands the boss a shortlist with "why we picked them" and "worth asking about", then books interviews (Tal says about 7 days per role on average).

For MIYO, the managed option is our core business: our staffing desk already does this for clients. So this PRD covers both halves:

1. **Self-serve after a match:** chat, async video questions, interview scheduling, a simple pipeline, and a hire event that goes to the MIYO ATS.
2. **MIYO Select** (working name, TBD (to confirm)): a company pays a fixed fee per role; the MIYO desk delivers a ranked shortlist of 3–5 interested, screened candidates within 7 days, with notes; the company picks who to interview and the desk books it.

**Goal:** every active match has one place for conversation, scheduling and status; a company can request, pay for and act on a Select shortlist without leaving the app.

## 2. Users and roles

| Role | Can |
|---|---|
| Recruiter (any member of the company) | Chat in the company's matches, propose interviews, move stages (seat needed to move stages), mark hired, request Select (OWNER/ADMIN), decide on Select candidates |
| Candidate | Chat, answer video questions, pick interview slots, withdraw |
| MIYO admin (desk) | Work Select requests: build the shortlist, confirm candidate interest, write notes, publish the shortlist, book interviews; read any chat only when a report is open on it (logged) |

## 3. User stories and acceptance criteria

### Matches and chat

**MC-1 Match inbox.** `/r/matches` lists active matches across roles (filter by role, stage, `Reply due`), each with candidate full name, role, stage chip, last message, timer chip if the first reply is due. `/c/matches` (PRD_06 §4.4) is the candidate's version.

**MC-2 First reply timer.** In a new match the company sees the banner `Ananya Rao accepted. Send your first message by 12 Dec, 14:20 IST to keep your Reliability score.` The first company message (text, video question or interview proposal) stops the timer and moves stage to `CHATTING`.

**MC-3 Chat basics.** Text messages up to 2,000 characters; messages appear for the other side within 3 s (poll every 3 s while the thread is open, or server-sent events; no websocket server required). Read receipts (`Seen 14:32`). Unread counts in nav. No attachments except video questions and answers in the beta; links are shown as plain text links.

**MC-4 Async video questions (Growth and up).** A recruiter can send up to 2 video questions per match, chosen from the role's async questions or typed fresh (≤ 200 chars). The candidate answers with a recording of up to 90 s (same recorder as the pitch, one prompt). The answer appears in the thread as a playable card. FREE plan: button shows a lock and `Video questions are on Growth and Team.`

**MC-5 Interview scheduling.** Recruiter presses `Propose interview`: mode (Video, Phone, Onsite), duration (30/45/60), 1–3 slots (date + time in the company's time zone, shown to the candidate in theirs), link or address. The candidate sees a card with the slots and picks one, or `None of these work` with a note. On pick, an `Interview` is `CONFIRMED`, stage moves to `INTERVIEW_SCHEDULED`, both get a system message and a downloadable `.ics` file.

**MC-6 After the interview.** After the slot time passes, the recruiter is prompted `How did the interview with Ananya go?` with `Move to Interviewed`, `No-show`, `Reschedule`. Optional private rating (1–5) and notes, visible only to the company.

**MC-7 Pipeline stages.** Stages: `New` → `Chatting` → `Interview scheduled` → `Interviewed` → `Offer` → `Hired`, plus `Closed` with reason. Recruiters with a seat can move forward or back with an optional note; each move posts a system message to the candidate only for `Interview scheduled`, `Offer`, `Hired`, `Closed` (wording in §6).

**MC-8 Pipeline board.** `/r/pipeline` shows a board per role (columns = stages, cards = candidate name, fit, days in stage) with drag-and-drop between columns and a list view toggle (table, DESIGN_SYSTEM §7.10). Keyboard alternative: a `Move to` menu on each card.

**MC-9 Mark hired.** Moving to `Hired` asks for start date and offered pay (optional, private). Effects: match `status = HIRED`, role hires count +1 (role auto-FILLED when hires = openings), an `OutboundWebhook` to the MIYO ATS is created (mock: `MOCK_SENT`) with the payload in §7.4, and both sides see `Hired. Congratulations from the MIYO desk.` (no exclamation mark, per copy rules).

**MC-10 Candidate withdraws.** A candidate can `Withdraw from this role` with an optional reason; match `CLOSED (CANDIDATE_WITHDREW)`, chat becomes read-only for both with a system message.

**MC-11 Close a match.** A recruiter can close with reason (`Not a fit`, `Role closed`, `No response`, `Other`). The candidate sees: `Northbridge Systems closed this conversation: Not a fit for Senior React Developer. Your profile stays live for other companies.`

**MC-12 Report.** Either side can report a message or the other party (`Report`, reason list + details). The report goes to admin (PRD_08). The reporter can block the company (candidate) at the same time.

### MIYO Select

**SE-1 Request Select.** From a role page or `/r/select`, an OWNER/ADMIN presses `Ask MIYO to shortlist this role`. A short brief form: must-haves (pre-filled from the role, editable), deal-breakers, ideal background (≤ 400), interview availability (pick up to 6 weekly slots), notes for the desk. Price shown up front: `₹25,000 + 18% GST per role. Shortlist of 3–5 interested candidates within 7 days. If we can't deliver 3, we refund the fee.` (amount and refund rule TBD (to confirm)).

**SE-2 Pay.** `Pay ₹29,500` goes to the mock checkout (PRD_08). On success: request `SUBMITTED`, `dueAt = paidAt + 7 days`, the desk is notified. Toast: `Request received for Cloud Architect. Divya Menon from the MIYO desk will call you by tomorrow 13:00 IST. Shortlist due 17 Dec.` (desk name filled when assigned; if unassigned: `The MIYO desk will call you by tomorrow 13:00 IST.`).

**SE-3 Track progress.** `/r/select/[id]` shows a 5-step tracker (Brief received → Search running → Candidates contacted → Shortlist ready → Interviews booked), the due date, the assigned desk member, and stats as the desk updates them (`Scored 140 · Contacted 18 · Interested 9 · Screened 6`).

**SE-4 Desk builds the shortlist.** In `/admin/select/[id]` the desk searches published candidates (search by skill, city, pay, fit to the role, using the same `fitScore`), adds 3–5 to the shortlist, sets rank, writes `Why we picked them` (≤ 300), up to 3 `Strengths` and up to 3 `Worth asking about`, and ticks `Candidate confirmed interest` with date (the desk spoke to them). The shortlist can't be published until each entry has notes and confirmed interest.

**SE-5 Shortlist ready.** On `Publish shortlist`, the company gets a notification and the page shows ranked cards (gold-50 header `MIYO SELECT · Shortlist for Cloud Architect · delivered 15 Dec`), each with the pitch, scores, why, strengths, worth asking, and `Interview` (accent) / `Pass` (secondary, reason). Candidates in a Select shortlist are shown **with full name**, because they've agreed to be put forward (TBD (to confirm)).

**SE-6 Pick to interview.** `Interview` creates a `Match` with `source = SELECT`, `status = ACTIVE`, stage `NEW`, no unlock spent, and opens a chat where the desk member is visible as a participant with the label `MIYO desk`. The desk proposes interview slots from the company's availability (MC-5) on the company's behalf.

**SE-7 Close.** The request closes when the company marks a hire from it (`outcome = HIRED`), or 30 days after the shortlist with no hire (`NO_HIRE`), or the company cancels before work starts (full refund) TBD (to confirm). If the desk can't deliver 3 confirmed candidates by `dueAt`, the admin marks `CLOSED` with a refund (PRD_08 refund path).

## 4. Screens

### 4.1 `/r/matches` and `/c/matches`
- Two-pane on desktop (list 360 px, thread rest), single pane with back on mobile.
- Empty company: `No active matches. Requests you send from the deck show up here when candidates accept.`
- Loading: skeleton list; thread loading: 4 skeleton bubbles.
- Error sending: message shows `Not sent. Tap to retry.` in danger text under the bubble.

### 4.2 Thread `/r/matches/[id]` and `/c/matches/[id]`
- Header: other party name (company with trust badge and reliability; candidate with title), role title + ref, stage chip, `Move to` (company), `…` menu (Close, Report, Withdraw for candidate).
- Right rail (desktop, company): candidate summary, contact details (revealed), resume download, scores, private notes and rating, interview card.
- Composer per DESIGN_SYSTEM §7.9. Read-only state for CLOSED/EXPIRED/HIRED with reason banner.

### 4.3 `/r/pipeline`
- Role selector, board/list toggle, counts per column (mono). Empty column: `None`. Drag shows a navy outline drop zone.

### 4.4 `/r/select` and `/r/select/[id]`
- List of requests with status chips and due dates; `Ask MIYO to shortlist a role` button.
- Detail: tracker, brief (read-only after payment), desk contact, stats, shortlist (when ready).
- States: awaiting payment (`Pay ₹29,500 to start`), in progress (`Shortlist due 17 Dec. We'll notify you.`), ready, closed.

### 4.5 `/admin/select` and `/admin/select/[id]`
- Queue: company, role, status, due (red under 48 h), assigned, shortlist count. `Assign to me`.
- Detail: brief, candidate search panel (filters + results with fit), shortlist editor (drag to rank, notes fields with counters, confirmed-interest checkbox + date), stats inputs, `Publish shortlist`, `Close with refund`.

## 5. Flow

```mermaid
flowchart TD
  subgraph Self-serve
    A[Match ACTIVE] --> B[First company message within 48 h]
    B --> C[Chatting]
    C -->|video question| C
    C --> D[Propose 1-3 slots]
    D --> E[Candidate picks: Interview scheduled]
    E --> F[Interviewed]
    F --> G[Offer]
    G --> H[Hired: ATS webhook, role hire count]
    C & E & F & G -->|close or withdraw| X[Closed]
  end
  subgraph MIYO Select
    S1[Ask MIYO to shortlist] --> S2[Brief + pay fee]
    S2 --> S3[Desk assigned, search, call candidates]
    S3 --> S4[3-5 confirmed, notes written]
    S4 --> S5[Shortlist ready]
    S5 -->|Interview| A
    S5 -->|Pass| S6[Reason recorded]
    S3 -->|fewer than 3 by due date| S7[Close + refund]
  end
```

## 6. Business rules

- Who sees what: company members see all their company's matches; candidates see only their own; desk sees Select matches and any match with an open report (audit-logged view).
- System messages to candidates (exact copy):
  - Interview scheduled: `Interview confirmed: Fri 12 Dec, 15:30 IST, 45 min, video call. Link: …`
  - Offer: `Northbridge Systems moved you to Offer for Senior React Developer. Expect details from Arjun Mehta here or by email.`
  - Hired: `Hired. Congratulations from the MIYO desk.`
  - Closed: MC-11 wording.
- Stage moves backwards are allowed except out of `Hired`.
- Video questions: max 2 per match; answers up to 90 s; no retake limit before sending.
- Interview slots must be at least 2 hours in the future and within 30 days.
- Select: one active Select request per role. Fee per role from `Setting` (INR or AED by company billing currency). Desk SLA 7 calendar days from payment.
- Hire webhook fires once per match (idempotent on `matchId`).

## 7. Core logic

### 7.1 Send message

```text
function sendMessage(user, matchId, kind, body?, videoKey?, meta?):
  expireDueRecords()
  m = Match(matchId); require participant(user, m) and m.status == ACTIVE
  if kind == VIDEO_QUESTION:
     require isCompany(user, m) and plan(m.company).features.asyncQuestions
     require count(Message where matchId and kind == VIDEO_QUESTION) < 2
  if len(body) > 2000: error TOO_LONG
  msg = Message.create({matchId, senderUserId: user.id, kind, body, videoKey, meta})
  if isCompany(user, m) and m.companyFirstReplyAt is null and kind in [TEXT, VIDEO_QUESTION, INTERVIEW_PROPOSAL]:
     m.companyFirstReplyAt = now(); if m.stage == NEW: moveStage(m, CHATTING, system=true)
     recomputeReliability(m.companyId)
  notify other side (debounced: one notification per thread per 10 min)
  track("message_sent", {kind, side, matchStage: m.stage})
```

### 7.2 Interviews

```text
function proposeInterview(user, m, slots, mode, durationMin, locationOrLink):
  require company member with seat (or desk for SELECT matches)
  require 1 <= len(slots) <= 3; each slot >= now()+2h and <= now()+30d
  iv = Interview.create({status: PROPOSED, slots, mode, durationMin, locationOrLink, proposedById: user.id})
  sendMessage(user, m.id, INTERVIEW_PROPOSAL, meta: {interviewId: iv.id})

function pickSlot(candidate, iv, slot | none, note?):
  if none: post TEXT "None of these times work. " + note; iv.status = CANCELLED; return
  require slot in iv.slots and slot > now()
  iv.chosenSlot = slot; iv.status = CONFIRMED
  moveStage(m, INTERVIEW_SCHEDULED)
  post SYSTEM INTERVIEW_CONFIRMED with formatted time in each viewer's zone; offer .ics download
```

### 7.3 Stage moves

```text
ORDER = [NEW, CHATTING, INTERVIEW_SCHEDULED, INTERVIEWED, OFFER, HIRED]
function moveStage(m, to, note?, by?):
  require m.status == ACTIVE
  if m.stage == HIRED: error STAGE_LOCKED
  PipelineEvent.create({matchId, fromStage: m.stage, toStage: to, byUserId: by, note})
  m.stage = to
  if to == HIRED: markHired(m)
  if to == CLOSED: m.status = CLOSED; m.closedAt = now(); require reason
  if to in [INTERVIEW_SCHEDULED, OFFER, HIRED, CLOSED]: post candidate-facing system message (§6)
  track("pipeline_stage_changed", {from, to, daysInPrevStage})
```

### 7.4 Hire and ATS webhook

```text
function markHired(m, startDate?, offeredPay?):
  m.status = HIRED
  role.hires += 1; if role.hires >= role.openings: role.status = FILLED
  if m.source == SELECT: selectRequest.outcome = HIRED; selectRequest.status = CLOSED
  payload = {
    matchId: m.id,
    candidate: {fullName, email, phone, currentTitle, skills: [names]},
    requisitionRef: role.ref,          # MG-####
    fitScore: m.fitScore,
    transcript: publishedPitch.transcript,
    videoUrl: signedUrl(publishedPitch.videoKey, 7 days),
    startDate, source: m.source
  }
  ts = unixSeconds(now()); body = JSON.stringify(payload)
  signature = hex(hmacSha256(ATS_WEBHOOK_SECRET or DEV_KEY, ts + "." + body))
  OutboundWebhook.upsert(by matchId, {target: MIYO_ATS, payload, signature, timestamp: ts,
                         status: ATS_WEBHOOK_MODE == live ? send() : MOCK_SENT})
  track("hire_recorded", {source, daysFromMatch})
```

### 7.5 Select

```text
function createSelectRequest(owner, role, brief):
  require role.company == owner.company and role.status in [OPEN, DRAFT] and company VERIFIED
  if exists SelectRequest(roleId, status not in [CLOSED, CANCELLED]): error SELECT_ALREADY_ACTIVE
  fee = company.billingCurrency == INR ? Setting.select_fee_inr : Setting.select_fee_aed
  req = SelectRequest.create({status: AWAITING_PAYMENT, brief, feeMinor: fee, feeCurrency})
  session = payments.createCheckout(fee, currency, purpose: SELECT_FEE, payload: {selectRequestId: req.id})
  return session.url

onPaymentSucceeded(SELECT_FEE, req):
  req.status = SUBMITTED; req.paymentId = payment.id; req.dueAt = now() + 7d; notify admins

function publishShortlist(admin, req):
  entries = SelectCandidate where requestId
  require 3 <= len(entries) <= 5
  require all(e.whyPicked and len(e.strengths) >= 1 and e.candidateConfirmedAt for e in entries)
  req.status = SHORTLIST_READY; req.shortlistSharedAt = now(); notify company owner + role HM

function decide(user, entry, decision, reason?):
  require entry.decision == PENDING
  if decision == INTERVIEW:
     m = Match.create({roleId: req.roleId, companyId, candidateId: entry.candidateId, source: SELECT,
                       status: ACTIVE, stage: NEW, acceptedAt: now(), companyReplyBy: now()+48h,
                       requestedById: user.id, fitScore: entry.score})
     # desk counts as company side for first reply
     entry.matchId = m.id; notify candidate "{company} wants to interview you for {role}. The MIYO desk will share times."
  entry.decision = decision; entry.passReason = reason; entry.decidedAt = now()
  track("select_candidate_decided", {decision, rank})

daily lazy check (on admin Select pages and company Select pages):
  for req where status == SHORTLIST_READY and shortlistSharedAt < now()-30d and no hire: status = CLOSED, outcome = NO_HIRE
```

## 8. Data

`Match`, `Message`, `Interview`, `PipelineEvent`, `OutboundWebhook`, `SelectRequest`, `SelectCandidate`, `Report`, `Notification`. Add `Role.hires` (Int, default 0) to DATA_MODEL. Company private notes and rating live on `Interview.feedback` / `Interview.rating` and a `MatchNote` table (`matchId`, `authorId`, `body`) visible to company members only.

## 9. API

| Method | Path | Notes |
|---|---|---|
| GET | `/api/matches?role=&stage=&replyDue=` | Company list |
| GET | `/api/matches/:id` | Match detail (full identity only if ACTIVE/HIRED/CLOSED-after-accept) |
| GET | `/api/matches/:id/messages?after=` | Poll for new messages |
| POST | `/api/matches/:id/messages` | `{ kind, body?, videoKey?, meta? }`; 403 `PLAN_FEATURE`; 409 `VIDEO_QUESTION_LIMIT`; 410 `MATCH_CLOSED` |
| POST | `/api/matches/:id/read` | Mark read up to a message id |
| POST | `/api/matches/:id/interviews` | Propose |
| POST | `/api/interviews/:id/pick` | `{ slot \| null, note? }` |
| POST | `/api/interviews/:id/outcome` | `{ outcome: "DONE" \| "NO_SHOW" \| "RESCHEDULE", rating?, feedback? }` |
| GET | `/api/interviews/:id/ics` | Calendar file |
| POST | `/api/matches/:id/stage` | `{ to, note?, reason?, startDate?, offeredPay? }`; 409 `STAGE_LOCKED` |
| POST | `/api/matches/:id/withdraw` | Candidate |
| POST | `/api/matches/:id/notes` | Company private note |
| POST | `/api/reports` | `{ targetType, targetId, reason, details?, alsoBlock? }` |
| GET | `/api/pipeline?roleId=` | Board data |
| GET/POST | `/api/select` | List / create (returns checkout URL) |
| GET | `/api/select/:id` | Detail |
| POST | `/api/select/:id/cancel` | Before work starts |
| POST | `/api/select/candidates/:entryId/decide` | `{ decision, reason? }` |
| GET | `/api/admin/select?status=` | Desk queue |
| POST | `/api/admin/select/:id/assign` | |
| GET | `/api/admin/select/:id/search?skill=&city=&minFit=` | Candidate search with fit |
| POST/PATCH/DELETE | `/api/admin/select/:id/entries[/:entryId]` | Shortlist editor |
| PATCH | `/api/admin/select/:id/stats` | `{ scored, contacted, interested, screened }` |
| POST | `/api/admin/select/:id/publish` | 422 `SHORTLIST_INCOMPLETE` |
| POST | `/api/admin/select/:id/close` | `{ outcome, refund: boolean }` |
| GET | `/api/admin/webhooks` | Outbound log (PRD_08) |

## 10. Edge cases

- Both sides typing at once / message order: order by server `createdAt`, then id.
- Interview slot in the past by the time the candidate opens it: slot is disabled with `This time has passed`.
- Time zones: Northbridge (IST) interviewing Mohammed (GST) shows `15:30 IST (14:00 GST)` to the company and `14:00 GST (15:30 IST)` to the candidate.
- Company moves to `Hired` without an interview: allowed, with a confirm `No interview is recorded. Mark as hired anyway?`
- Candidate hired by one company while in other active matches: other companies see nothing automatic (beta); the candidate is prompted `You've been hired. Close your other conversations?` with one-tap withdraw-all.
- Select candidate later found already in an active deck match with the same role: the shortlist editor blocks adding them (`Already in a match for this role`).
- Select request for a role that gets closed: request cancelled, refund if shortlist not yet delivered (TBD (to confirm)).
- Report on a message: message is hidden for the reporter immediately; admin can hide it for both.

## 11. Analytics events

`match_opened {side}`, `message_sent {kind, side}`, `first_reply_sent {hoursAfterAccept}`, `video_question_sent`, `video_answer_sent {durationSec}`, `interview_proposed {slots, mode}`, `interview_confirmed {hoursToPick}`, `interview_outcome {outcome}`, `pipeline_stage_changed {from, to}`, `hire_recorded {source}`, `ats_webhook_created {mode}`, `match_closed {reason, side}`, `match_withdrawn`, `report_created {targetType, reason}`, `select_requested`, `select_paid {currency, amount}`, `select_shortlist_published {count, hoursToDeliver}`, `select_candidate_decided {decision, rank}`, `select_closed {outcome, refunded}`.

## 12. Success metrics

- ≥ 60% of active matches reach `Interview scheduled`.
- Median time from match accepted to interview confirmed ≤ 3 days.
- Select: shortlist delivered within 7 days for ≥ 90% of requests; ≥ 2 of 5 shortlisted candidates picked for interview on average; ≥ 40% of Select requests end in a hire.
- Ghosting: candidate-reported "company stopped replying" ≤ 5% of active matches.

## 13. Out of scope

Real calendar integrations (Google/Outlook), real video call hosting, email or WhatsApp delivery of messages, offer letter generation, e-signature, payroll or onboarding after hire, desk calling tools.

## 14. QA checklist

- [ ] Sneha opens M3 (Karthik): timer banner shows under 12 h in warning colour; sending a text clears it and moves stage to Chatting.
- [ ] Kavya opens M1: interview card shows Fri slot in IST; Ananya's view shows the same slot.
- [ ] Omar (Team) sends a video question to Aisha (M7); log in as Aisha and answer with the fake camera; answer card plays for Omar.
- [ ] Sneha (FREE) sees the video question button locked with the exact message.
- [ ] Propose 3 slots as Kavya to Priya (M10), pick one as Priya → `Interview scheduled`, both see the system message, `.ics` downloads.
- [ ] Move M6 (Mohammed) to Hired → match HIRED, MG-0106 FILLED (openings 1), `/admin/webhooks` shows one `MOCK_SENT` row with a 64-hex signature and the `MG-0106` ref.
- [ ] Candidate withdraw makes the thread read-only for both.
- [ ] Omar opens S1: 4 ranked cards with notes; `Interview` on Faisal creates an ACTIVE SELECT match without changing the unlock count; `Pass` on Ravi requires a reason.
- [ ] Kavya requests Select for MG-0103: pays ₹29,500 with UPI `success@miyo` → SUBMITTED with due date +7 days. (MG-0102 already has S2 and must return `SELECT_ALREADY_ACTIVE`.)
- [ ] Divya opens S2, adds 3 candidates with notes and confirmed interest, publishes → Kavya gets a notification and sees the shortlist. Publishing with 2 entries fails with `SHORTLIST_INCOMPLETE`.
- [ ] Reports from chat appear in `/admin/reports`.
- [ ] Screenshots: match list (both sides), thread with timer, thread with interview card, video question/answer, pipeline board and list, Select request form, Select tracker, Select shortlist (company), admin Select editor.

## 15. Open questions

- Product name for the managed shortlist ("MIYO Select" is a working name): TBD (to confirm).
- Select fee (₹25,000 / AED 1,099 per role) and the "fewer than 3 = refund" guarantee: TBD (to confirm).
- Do Select candidates appear with full names before the company picks them? Default yes, because the desk confirmed consent. TBD (to confirm).
- Should the hire webhook fire at `Offer` instead of `Hired` for the ATS's purposes? TBD (to confirm).
