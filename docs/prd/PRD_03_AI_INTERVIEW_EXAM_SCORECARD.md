# PRD 03: AI interview, skill exams and the score card

Version 1.0 · 10 Dec 2026 · Depends on: PRD_02, TECH_STACK §4 (AI adapter), DESIGN_SYSTEM §7.8

## 1. Problem and goal

Companies don't trust self-declared skills, and every company re-tests the same candidate. Tal puts an interview score on each card (it reports 309K AI interviews taken); Turing has candidates prove a skill once and reuse it. MIYO wants both: **skill exams** that turn a declared skill into a verified badge, and a **short AI interview** that produces a score card companies can read in 30 seconds.

**Goal:** a candidate can take a timed skill exam and a 5-question video AI interview, see a clear score card, choose whether to publish it, and ask for a human review. Companies see published scores on cards and profiles. Everything works with `AI_PROVIDER=mock` and no keys.

Ground rules (from the knowledge base, non-negotiable):
1. Candidates are told before they start that AI scores them, and can ask for a human review.
2. AI never rejects anyone. Scores inform; people decide.
3. Integrity signals raise a flag for review, never an automatic fail.
4. Failed exams can be retaken after a cool-off.
5. Scores expire so profiles stay current.

## 2. Users and roles

| Role | Can |
|---|---|
| Candidate | Start, take and submit exams and interviews; see own results; publish or hide each score; request human review |
| Recruiter | See published scores and rubric evidence on the blind and full profile; never sees unpublished scores or integrity details beyond "Reviewed by MIYO" |
| MIYO admin | Review flagged sessions and human-review requests; confirm or adjust scores with a note |

## 3. User stories and acceptance criteria

**AI-1 See what's available.** `/c/assessments` lists: each of my skills with an exam (status: Not taken, Score 91 · Verified, Score 68 · Retake from 9 Jan 2027, Expired), and the AI interview for my current title (status similarly).

**AI-2 Consent screen.** Before any assessment I see: what it is, how long, what is recorded, that AI scores it, that I can request a human review, and that companies only see it if I publish it. I must tick `I understand AI will score this and I can ask for a human review.` to start.

**AI-3 Skill exam.**
- 10 multiple-choice questions + 1 short task, drawn from the question bank for that skill (mixed difficulty: 3 easy, 4 medium, 3 hard), in random order. 20-minute timer (mono, top right). One question per screen, `Previous` / `Next`, a question map to jump.
- Short task: textarea (or code editor with monospace font) up to 1,500 characters.
- Auto-submit at 0:00 with `Time's up. We submitted your answers.`
- Score = MCQ 80% weight (correct / 10) + short task 20% (AI adapter 0–100). Rounded integer.
- Score ≥ 70 → skill `verifiedBy = EXAM`, badge with score and date. Below 70 → no badge, retake after cool-off.

**AI-4 AI interview.**
- 5 questions: 4 generated for my role family and title by `ai.generateInterviewQuestions` (mock picks from the bank), and 1 follow-up generated from my answer to question 2 (`ai.generateFollowUp`).
- Each question: 30 s to read and think, then up to 2 minutes of video answer (MediaRecorder). One retake per question. Text answer fallback if the camera is unavailable (score card marks `Answered in text`).
- After the last answer: `Scoring your interview. This takes under a minute.` Mock scoring returns in 2 s.
- Rubric (each 1–5, with one quoted line of evidence): Communication, Depth of experience, Problem solving, Role fit. Weighted score = (Communication 25% + Depth 30% + Problem solving 30% + Role fit 15%) mapped to 0–100.

**AI-5 Score card.** After scoring I see the score card (DESIGN_SYSTEM §7.8): score, verdict word, rubric with evidence, integrity line, and two buttons `Show on my profile` (default off) and `Request a human review`.

**AI-6 Publish control.** Published scores appear on my card (`AI interview 86`) and profile; unpublished ones are visible only to me and admins. I can unpublish any time.

**AI-7 Human review.** `Request a human review` asks for an optional note (≤ 300 chars) and sets `HUMAN_REVIEW`. Admin can confirm or adjust the score with a note. I'm notified: `Divya from the MIYO desk reviewed your interview. Score changed from 58 to 66. Note: "Answer 3 was cut off by the recording; scored from the transcript."`

**AI-8 Integrity flags.** The client reports tab switches (`visibilitychange`), paste events in the short task, and full-screen exits (exam only, if full screen was entered). Server adds flags: `TAB_SWITCH_3_PLUS`, `PASTE_IN_TASK`, `ANSWER_TOO_FAST` (MCQ answered in < 3 s on average). Any flag sets status `FLAGGED` after scoring; the score is computed but marked `Pending review` and cannot be published until an admin clears it.

**AI-9 Retake and expiry.** Exam retake cool-off 30 days (TBD (to confirm); Turing uses 3 months). Interview retake cool-off 14 days (TBD). Scores expire after 12 months (TBD); expired scores are hidden from companies and shown to me as `Expired. Retake to show it again.`

**AI-10 Company view.** On the swipe card, the best published score appears in the chip row (`Interview 86`). On the full profile, a `Scores` section lists each score card in read-only form with `Scored by AI · Reviewed by MIYO` when reviewed. Integrity details are not shown to companies.

## 4. Screens

### 4.1 `/c/assessments`
- Two sections: `Skill exams`, `AI interview`. Each row: name, status chip, score in mono if any, action (`Start`, `View result`, `Retake from 9 Jan 2027` disabled).
- Empty (no exam skills): `None of your skills has an exam yet. Exams exist for React, TypeScript, Node.js, Go, SQL, Python, AWS and Kubernetes.`
- Loading skeleton; error banner.

### 4.2 `/c/assessments/[id]/start` (consent)
- Title (`React exam` / `AI interview: Senior React Developer`), 4 facts in a definition list (Length, Questions, Recorded, Who sees it), checkbox, `Start now` (accent). Camera check for interviews (preview tile + `Camera and microphone working`).

### 4.3 `/c/assessments/[id]/exam`
- Header: question `4 of 11`, timer, `Submit exam` (secondary, confirm sheet listing unanswered count).
- Body: question text (body-lg), 4 option rows (radio, 52 px each, full-width), or short-task editor.
- States: autosave indicator `Saved 14:21`, offline (`You're offline. Answers are saved on this device and will send when you reconnect.`), time-low (timer turns warning at 2:00).

### 4.4 `/c/assessments/[id]/interview`
- Question card with think timer (30 s) then answer timer (2:00), recorder tile, `Stop and continue`, `Retake (1 left)`.
- Between questions: progress `Question 3 of 5`.
- States: camera denied → text fallback offer; upload failed → retry keeps blob.

### 4.5 `/c/assessments/[id]/result`
- Score card; for exams also a per-question breakdown showing which were right (no correct answers revealed for wrong ones, to protect the bank: shows `Incorrect`), and the short-task feedback sentence.
- `Pending review` state for FLAGGED/HUMAN_REVIEW.

### 4.6 Recruiter: score section on `/r/candidates/[id]`
- Read-only score cards; empty: `No published scores yet.`

## 5. Flow

```mermaid
flowchart TD
  A[/c/assessments/] --> B[Consent + camera check]
  B --> C{type}
  C -->|EXAM| D[10 MCQ + 1 task, 20 min]
  C -->|INTERVIEW| E[4 questions + 1 follow-up, video]
  D --> F[Submit or auto-submit]
  E --> F
  F --> G[AI adapter scores]
  G --> H{integrity flags?}
  H -->|yes| I[FLAGGED: admin review]
  H -->|no| J[SCORED: score card]
  I -->|admin clears or adjusts| J
  J --> K{candidate publishes?}
  K -->|yes| L[Score on card and profile; exam >= 70 gives badge]
  K -->|no| M[Private]
  J -->|request human review| N[HUMAN_REVIEW] --> O[Admin confirms or adjusts] --> J
```

## 6. Business rules

- One `IN_PROGRESS` assessment at a time per candidate.
- An exam started and abandoned for more than its time limit + 10 min becomes `ABANDONED` and counts as an attempt (cool-off applies) TBD (to confirm).
- Correct answers (`correctIndex`) never leave the server.
- Mock determinism: the same responses always give the same score.
- Verdict bands: 85+ STRONG, 70–84 SOLID, 50–69 MIXED, < 50 NEEDS_WORK.
- Fit score (PRD_06) uses the **published** assessment scores only.

## 7. Core logic

### 7.1 Start

```text
function startAssessment(candidate, type, skillId?, roleTitle?):
  if exists Assessment(candidate, status IN_PROGRESS): error ASSESSMENT_IN_PROGRESS
  last = latest Assessment(candidate, type, skillId)
  if last and last.retakeAvailableAt > now(): error RETAKE_LOCKED(last.retakeAvailableAt)
  a = Assessment.create(status: IN_PROGRESS, startedAt: now(),
        deadlineAt: type == EXAM ? now()+20m : now()+40m, aiProvider: ai.name)
  if type == EXAM:
     items = pick(QuestionBank where skillId and kind MCQ, easy 3, medium 4, hard 3, seeded by a.id)
             + pick(1 SHORT_TASK)
  else:
     qs = ai.generateInterviewQuestions({roleFamily, title, skills}) -> 4 prompts
     items = qs as VIDEO_QUESTION (order 1..4)    # follow-up inserted later as order 3
  save items (without exposing correctIndex)
  track("assessment_started", {type, skill})
```

### 7.2 Answer and follow-up

```text
function saveAnswer(a, itemId, response | videoKey, timeSpentSec):
  require a.status == IN_PROGRESS and now() <= a.deadlineAt + 30s grace
  item.response = ...; item.timeSpentSec = ...
  if a.type == INTERVIEW and item.order == 2:
     transcript = ai.transcribe(videoKey) or response
     follow = ai.generateFollowUp(item.prompt, transcript)
     insert FOLLOW_UP item at order 3 (shift others)
```

### 7.3 Score

```text
function submitAssessment(a, integrityClient):
  a.status = SUBMITTED; a.submittedAt = now()
  if a.type == EXAM:
     mcq = items.MCQ; correct = count(i.response == i.correctIndex)
     task = ai.scoreShortTask(taskItem.prompt, taskItem.response)  # 0..100
     score = round(0.8 * (correct / len(mcq)) * 100 + 0.2 * task.score)
     rubric = null
  else:
     for each item: item.transcript = ai.transcribe(item.responseVideoKey) or item.response
     r = ai.scoreInterview(items, RUBRIC)   # {communication, depth, problemSolving, roleFit: 1..5, evidence: {...}}
     score = round(((r.communication*0.25 + r.depth*0.30 + r.problemSolving*0.30 + r.roleFit*0.15) - 1) / 4 * 100)
     rubric = r
  flags = []
  if integrityClient.tabSwitches >= 3: flags += TAB_SWITCH_3_PLUS
  if integrityClient.pastes > 0 and a.type == EXAM: flags += PASTE_IN_TASK
  if a.type == EXAM and avg(mcq.timeSpentSec) < 3: flags += ANSWER_TOO_FAST
  a.score = score; a.verdict = verdictFor(score); a.rubric = rubric
  a.integrity = {...integrityClient, flags}
  a.status = flags.empty ? SCORED : FLAGGED
  a.scoredAt = now(); a.expiresAt = now() + 12 months
  a.retakeAvailableAt = now() + (a.type == EXAM ? 30d : 14d)
  if a.type == EXAM and a.status == SCORED and score >= 70:
     CandidateSkill(skillId).verifiedBy = EXAM; examScore = score; verifiedAt = now()
  if a.status == FLAGGED: notify admins
  track("assessment_completed", {type, score, flagged: !flags.empty})
```

### 7.4 Mock AI adapter (deterministic)

```text
mock.scoreShortTask(prompt, answer):
  if empty(answer): return {score: 0, feedback: "No answer submitted."}
  kw = rubricHints(prompt).keywords
  coverage = count(k in lower(answer) for k in kw) / len(kw)
  lengthFactor = clamp(wordCount(answer) / 80, 0.3, 1)
  jitter = (hash(prompt + answer) % 11) - 5            # -5..+5
  return {score: clamp(round(coverage*70 + lengthFactor*30 + jitter), 0, 100),
          feedback: "Covered " + listCovered + ". Missing " + listMissing + "."}

mock.scoreInterview(items, rubric):
  for each criterion c:
     base = 2 + min(2, avgWords(items)/60) + keywordHits(items, c)/3
     c.score = clamp(round(base + ((hash(itemsText + c) % 3) - 1)), 1, 5)
     c.evidence = longest sentence from the best-matching answer (≤ 25 words)
  return rubric

mock.generateFollowUp(q, transcript):
  noun = first capitalised technical term in transcript or "that project"
  return "You mentioned " + noun + ". What would you do differently if you did it again?"
```

### 7.5 Admin review

```text
function reviewAssessment(admin, a, action, newScore?, note):
  require a.status in [FLAGGED, HUMAN_REVIEW]
  if action == ADJUST: require 0 <= newScore <= 100 and note
  old = a.score
  a.score = action == ADJUST ? newScore : a.score
  a.verdict = verdictFor(a.score); a.status = SCORED; a.reviewedById = admin.id; a.reviewNote = note
  re-run exam badge rule
  notify candidate with old -> new and note
  audit("assessment.review", a, {old, new: a.score})
```

## 8. Data

`Assessment`, `AssessmentItem`, `QuestionBankItem`, `CandidateSkill` (badge), `Notification`, `AuditLog`. Video answers stored at `assessments/<assessmentId>/<itemId>.webm`.

## 9. API

| Method | Path | Notes |
|---|---|---|
| GET | `/api/assessments` | Own list with availability and lock dates |
| POST | `/api/assessments` | `{ type, skillId?, roleTitle?, consent: true }`; 409 `ASSESSMENT_IN_PROGRESS`; 423 `RETAKE_LOCKED { availableAt }`; 422 `CONSENT_REQUIRED` |
| GET | `/api/assessments/:id` | Items without `correctIndex`; remaining time |
| PUT | `/api/assessments/:id/items/:itemId` | `{ response? , timeSpentSec }` or multipart video; 410 `DEADLINE_PASSED` |
| POST | `/api/assessments/:id/integrity` | `{ tabSwitches, pastes, fullscreenExits }` (batched every 10 s) |
| POST | `/api/assessments/:id/submit` | Returns result |
| POST | `/api/assessments/:id/publish` | `{ published: boolean }`; 409 if FLAGGED / HUMAN_REVIEW / EXPIRED |
| POST | `/api/assessments/:id/human-review` | `{ note? }` |
| GET | `/api/admin/assessments?status=FLAGGED,HUMAN_REVIEW` | Queue (PRD_08) |
| POST | `/api/admin/assessments/:id/review` | `{ action: "CONFIRM" \| "ADJUST", newScore?, note }` |

## 10. Edge cases

- Browser closed mid-exam: on return within the deadline the timer continues from the server's `deadlineAt`; after it, the exam auto-submits with whatever was saved.
- Clock skew: the client timer is cosmetic; the server deadline rules.
- Question bank too small for a skill (fewer than 10 MCQs): exam is not offered; show `Exam coming soon`.
- AI adapter error (real provider down): status stays `SUBMITTED`, candidate sees `We've saved your answers. Your score will be ready within the hour.`, admin queue shows it; mock never errors.
- Candidate changes role title after an interview: old interview stays valid; a new interview for the new title is available (cool-off does not apply to a different title).
- Exam taken on a skill later removed from the profile: score kept but hidden.

## 11. Analytics events

`assessment_viewed`, `assessment_consent_given {type}`, `assessment_started {type, skill}`, `assessment_item_answered {type, order, timeSpentSec}`, `assessment_completed {type, score, verdict, flagged}`, `assessment_published {type, published}`, `assessment_human_review_requested`, `assessment_reviewed {action, delta}`, `skill_verified {skill, source: "EXAM"}`.

## 12. Success metrics

- ≥ 40% of published candidates hold at least one verified skill within 30 days.
- ≥ 30% take the AI interview; ≥ 70% of those publish the score.
- Human review requests ≤ 10% of interviews; adjusted scores ≤ 3% (tells us the rubric holds up).
- Recruiters: request-match rate on cards with a published interview score is higher than without (target +20% relative).

## 13. Out of scope

Live proctoring, face matching, voice-only AI interviewer (Round1-style real-time conversation), code execution sandbox, adaptive difficulty, certificates issued by MIYO.

## 14. QA checklist

- [ ] Karthik sees Node.js retake locked with the exact date format.
- [ ] Sameer (after onboarding with React) can take the React exam end to end; score card shows; ≥ 70 produces a badge on profile and card.
- [ ] Timer auto-submits (use demo clock or a test-only short limit via `DEMO_TOOLS_ENABLED` query `?testLimitSec=20`).
- [ ] Tab switching 3 times produces `FLAGGED`, and `Show on my profile` is disabled with `Pending review by the MIYO desk.`
- [ ] AI interview with fake camera: 5 questions including a follow-up that quotes a term; score card rubric has 4 rows with evidence.
- [ ] Human review request appears in admin queue; admin adjust changes the score and notifies the candidate.
- [ ] Recruiter view never shows unpublished scores (check Zoya's React 64 is absent from her card and API JSON).
- [ ] `correctIndex` never appears in any network response (Playwright response listener).
- [ ] Screenshots: assessments list, consent, exam question, short task, interview question, score card (exam and interview), pending review.

## 15. Open questions

- Cool-off lengths and score expiry: 30 days / 14 days / 12 months proposed. TBD (to confirm).
- Pass mark for a verified badge: 70 proposed. TBD (to confirm).
- Which real AI provider for scoring and transcription: TBD (to confirm).
- Does an abandoned exam count as an attempt? TBD (to confirm).
