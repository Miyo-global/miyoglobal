# PRD 02: Candidate profile and 60-second video pitch

Version 1.0 · 10 Dec 2026 · Depends on: PRD_01, DESIGN_SYSTEM §7.4, 7.6, 7.7

## 1. Problem and goal

CVs hide how people think and talk, and keyword filters reward the best CV writer, not the best hire. Tal shows a person on a rich card with a video and a score. We go further: a short, guided **60-second pitch** is the centre of the profile, the card is **blind first** (first name and last initial only), and the MIYO desk reviews every pitch before companies see it.

**Goal:** a candidate can build a profile, record or upload a pitch, get it reviewed and publish it to the deck, all from a phone, with full control over what companies see before a match.

## 2. Users and roles

| Role | Can |
|---|---|
| Candidate | Edit own profile; record, preview, submit, retake, publish, pause own pitch; choose which assessment scores to show; block companies; download own data |
| MIYO admin | Review pitches (approve, request changes, reject), verify certificates and skills |
| Recruiter | Sees only the **blind view** of a published profile (deck, shortlist, share link) or the **full view** after a match |

## 3. User stories and acceptance criteria

**CP-1 Guided recording.** As a candidate I want three short prompts, so that I don't freeze in front of the camera.
- `/c/pitch` shows the recorder (DESIGN_SYSTEM §7.7) with prompts: `1 · A recent win` ("Tell us about one thing you shipped or fixed, with a number if you can."), `2 · Your stack` ("What tools and skills do you use every week?"), `3 · When you can start` ("Your notice period, where you want to work, and what kind of team you want.").
- Each prompt records up to 20 s with a visible countdown; I can retake any single prompt before moving on.
- The three takes are joined client-side into one file (or uploaded as three segments and stitched on the server with ffmpeg; either is fine). Total ≤ 60 s.

**CP-2 Upload instead.** As a candidate on a laptop without a camera I want to upload a video.
- `Upload a video instead` accepts MP4, MOV or WebM up to 60 s and 100 MB. Longer files are refused: `This video is 1:24. Pitches can be up to 60 seconds.`

**CP-3 Preview before submitting.** Given I've recorded, when I open preview, then I see the video with auto-captions, the transcript (editable for typos only, max 10% character change), and a pull quote picked by the AI adapter that I can replace with another sentence from the transcript.

**CP-4 Automatic checks.** When I submit, the server runs checks: length 15–60 s, audio present (not silent), face present (mock: always true for recordings; for uploads true), profanity in transcript. Failures block submission with a specific message, e.g. `We couldn't hear any audio. Check your microphone and record again.`

**CP-5 Desk review.** As a candidate I want to know what happens after I submit.
- Pitch status becomes `SUBMITTED`, profile `IN_REVIEW`. Home shows `Sent to the MIYO desk. We review pitches within one working day, usually by 18:00 IST.`
- Admin outcome: `APPROVED` → I get a notification and a `Publish my pitch` button; `CHANGES_REQUESTED` → I see the reviewer's note and a `Record again` button; `REJECTED` → I see the reason and can record a new version after 24 h.

**CP-6 Publish and pause.** Given my pitch is approved, when I press `Publish my pitch`, then my profile becomes `PUBLISHED` and appears in matching decks within 1 minute. I can `Pause my profile` any time; paused profiles leave all decks at once, but existing matches continue.

**CP-7 Profile blocks.** As a candidate I want to fill the blocks companies read after the video.
- Headline (≤ 90), What I bring (≤ 400), A project I'm proud of (≤ 400), My journey (≤ 600), experience timeline (jobs and education; employer names are hidden before a match and I write a descriptor such as "Fintech, 200 people, Bengaluru"), certificates (name, issuer, date, optional file), skills (from onboarding, editable), pay, notice, work modes, phone and LinkedIn (private until match), resume (private until match).
- Each block shows a character count. Saving is per block (`Save` per card), not one giant form.

**CP-8 Blind preview.** As a candidate I want to see exactly what a company sees.
- `/c/profile/preview` renders the same `SwipeCard` and full-profile components the recruiter sees, with a toggle `Before match` / `After match`.
- Before match: first name + last initial, no photo, employer descriptors only, pay band shown as `Band only`, no phone, LinkedIn, email or resume.

**CP-9 Profile strength.** I see a strength meter (0–100) with the next best action, e.g. `Add a certificate to reach 85%.`

**CP-10 Block a company.** From settings or from a match request I can block a company: `Northbridge Systems won't see your profile or contact you.` Unblocking is possible.

**CP-11 Candidate home.** `/c/home` shows, in order: any action due (match request with timer, chat reply due), pitch status card, profile strength, assessments card (PRD_03), and `Roles for you` entry point (PRD_06).

## 4. Screens

### 4.1 `/c/home`
- Cards stacked: `Action needed` (only if any), `Your pitch` (status chip + thumbnail + action), `Profile strength`, `Prove a skill` (exams), `Roles for you` (count of roles in deck).
- Empty (new candidate, no pitch): one card `Record your 60-second pitch. Companies see it before your name.` with `Record my pitch`.
- Loading: skeleton cards. Error: banner with retry.

### 4.2 `/c/pitch` (recorder)
- States: `permission-needed` (explain + `Allow camera`), `permission-denied` (browser steps + upload fallback), `ready`, `recording` (countdown, red dot, `Stop`), `review-take` (play take, `Retake this prompt` / `Use this take`), `uploading` (progress bar with percent in mono), `upload-failed` (`Upload stopped at 64%. Check your connection and try again.` + retry keeps the local blob), `done` → preview.
- If a pitch is already `SUBMITTED`: recorder is locked with `Your pitch is with the MIYO desk. You can record a new one after the review.`

### 4.3 `/c/pitch/preview`
- Video player with captions, transcript editor, pull-quote picker (radio list of up to 5 sentences), auto-check results list (each with pass or fail icon and text), `Submit for review` (accent), `Record again` (secondary).
- Error on submit: specific auto-check failure.

### 4.4 `/c/profile`
- Sections as cards in this order: Header (name, title, city, notice, pay, visibility chip, `Preview as a company`), Pitch, What I bring, A project I'm proud of, My journey, Experience, Skills (with verified badges and `Take exam` links), Certificates, Assessments shown (toggle per score), Private details (phone, LinkedIn, resume), Visibility (`Pause my profile`).
- Empty block state: one line prompt, e.g. `Add one project with a number in it. Companies read this right after your video.`

### 4.5 `/c/profile/preview`
- Toggle `Before match` / `After match`. Banner `This is what Northbridge Systems would see.` (generic company name `a company` if none).

### 4.6 `/c/settings`
- Blocked companies list, notification preferences (in-app only in the beta), `Download my data` (JSON export), `Delete my account` (soft delete, confirm sheet with typed `DELETE`).

## 5. Flow

```mermaid
flowchart TD
  A[Onboarding done] --> B[/c/pitch recorder/]
  B -->|3 prompts x 20 s| C[Preview + transcript + pull quote]
  B -->|upload| C
  C --> D{Auto checks pass?}
  D -->|no| B
  D -->|yes| E[Pitch SUBMITTED, profile IN_REVIEW]
  E --> F{MIYO desk review}
  F -->|changes requested| B
  F -->|rejected| G[Wait 24 h, new version]
  F -->|approved| H[Candidate presses Publish]
  H --> I[Profile PUBLISHED, enters decks]
  I -->|Pause| J[PAUSED, leaves decks]
  J -->|Resume| I
```

## 6. Business rules

- One live (`PUBLISHED`) pitch per candidate. A new approved version replaces the old one only when the candidate publishes it; the old one becomes `ARCHIVED`.
- A profile can be `PUBLISHED` only if: approved pitch, ≥ 1 skill, pay and notice set.
- Blind rules (enforced server-side in a single `toBlindProfile()` serializer): show `firstName + " " + lastName[0] + "."`, title, city, country, years, notice, workModes, skills with verification, published assessment scores, pitch, pull quote, transcript, headline, whatIBring, projectProud, myJourney, experience with `orgDescriptor` only, certificates (name and issuer, no file). Hide everything else.
- Full view after match adds last name, email, phone, LinkedIn, resume download, employer names.
- Video watermark text is rendered client-side over the player and baked into nothing (beta). Download is disabled.
- Pitch review SLA: one working day (Mon–Sat, 09:00–18:00 IST or GST) TBD (to confirm).

## 7. Core logic

### 7.1 Profile strength

```text
function computeStrength(p):
  score = 0
  if p.pitch.status in [APPROVED, PUBLISHED]: score += 30
  if p.headline: score += 5
  if p.whatIBring: score += 10
  if p.projectProud: score += 10
  if p.myJourney: score += 5
  if count(p.experience where kind == JOB) >= 1: score += 10
  if count(p.skills) >= 3: score += 10
  if any(p.skills.verifiedBy != NONE): score += 10
  if count(p.certificates) >= 1: score += 5
  if p.phone or p.linkedinUrl: score += 5
  return min(score, 100)

nextBestAction = first missing item in the order above, as a sentence:
  "Add a certificate to reach {score+5}%."
```

### 7.2 Submit pitch

```text
function submitPitch(candidate, pitchId):
  pitch = Pitch.get(pitchId) where candidateId == candidate.id and status == DRAFT
  if Pitch.exists(candidateId, status == SUBMITTED): error PITCH_ALREADY_IN_REVIEW
  checks = {
    lengthOk: 15 <= pitch.durationSec <= 60,
    audioOk: storage.probeAudio(pitch.videoKey).meanVolumeDb > -50,   # mock: true unless file has no audio stream
    faceDetected: true,                                                 # mock
    profanity: containsProfanity(pitch.transcript)
  }
  if not checks.lengthOk or not checks.audioOk or checks.profanity:
      pitch.autoChecks = checks; return error AUTO_CHECK_FAILED(checks)
  pitch.status = SUBMITTED; pitch.submittedAt = now()
  profile.visibility = IN_REVIEW (unless already PUBLISHED with an older pitch: then stays PUBLISHED)
  notify admins (kind PITCH_SUBMITTED)
  track("pitch_submitted", {durationSec, method})
```

### 7.3 Transcript and pull quote (mock AI)

```text
transcript = ai.transcribe(videoKey)          # mock returns placeholder text for new recordings
sentences = splitSentences(transcript)
candidates = sentences ranked by: has a number (+2), length 8..22 words (+1), starts with "I " (+1)
pullQuote = candidates[0]                     # candidate may pick another
captionsVtt = buildVtt(transcript, prompts)   # evenly time sentences within each prompt range
```

### 7.4 Desk review (admin)

```text
function reviewPitch(admin, pitchId, decision, note):
  require pitch.status == SUBMITTED
  if decision in [CHANGES_REQUESTED, REJECTED] and not note: error NOTE_REQUIRED
  pitch.status = decision; pitch.reviewedById = admin.id; pitch.reviewNote = note; pitch.reviewedAt = now()
  if decision == APPROVED and candidate had no published pitch: profile.visibility stays IN_REVIEW until candidate publishes
  if decision == REJECTED: candidate.nextPitchAllowedAt = now() + 24h
  notify candidate (PITCH_REVIEWED, decision, note)
  audit("pitch.review", pitch, decision)
```

## 8. Data

`CandidateProfile`, `Pitch`, `Experience`, `Certificate`, `CandidateSkill`, `BlockedCompany`, `Notification`, `AuditLog`. Storage keys: `pitches/<candidateId>/v<version>.<ext>`, `posters/...jpg`, `captions/...vtt`, `certificates/<candidateId>/<id>.<ext>`, `resumes/<candidateId>.pdf`.

## 9. API

| Method | Path | Notes |
|---|---|---|
| GET | `/api/candidate/me` | Full own profile |
| PATCH | `/api/candidate/me` | Partial update by block: `{ block: "headline" \| "whatIBring" \| ..., value }` |
| POST/PATCH/DELETE | `/api/candidate/experience[/:id]` | |
| POST/DELETE | `/api/candidate/certificates[/:id]` | Multipart for the file |
| PUT | `/api/candidate/skills` | `[{ skillId, level, years }]` 1–8 |
| POST | `/api/pitch` | Create DRAFT; returns `{ pitchId, uploadUrl }` |
| PUT | `/api/pitch/:id/upload` | Multipart video (or segments); 413 `TOO_LARGE`, 422 `TOO_LONG` |
| GET | `/api/pitch/:id` | With transcript, captions, checks |
| PATCH | `/api/pitch/:id` | `{ transcript?, pullQuote? }` (transcript change ≤ 10%) |
| POST | `/api/pitch/:id/submit` | 409 `PITCH_ALREADY_IN_REVIEW`, 422 `AUTO_CHECK_FAILED` |
| POST | `/api/pitch/:id/publish` | Requires APPROVED |
| POST | `/api/candidate/visibility` | `{ action: "pause" \| "resume" }` |
| POST/DELETE | `/api/candidate/blocks/:companyId` | |
| GET | `/api/candidate/export` | JSON download |
| GET | `/api/candidate/:id/blind` | Used by recruiter views; enforces blind serializer |
| GET | `/api/media/[...key]` | Signed, permission-checked |
| POST | `/api/admin/pitches/:id/review` | `{ decision, note }` (PRD_08) |

## 10. Edge cases

- Camera works but microphone is blocked: recorder shows `We can see you but can't hear you. Allow the microphone and try again.`
- Browser without MediaRecorder (old Safari): upload-only mode with a note.
- Phone call interrupts recording: the take is discarded with `Recording stopped. Record prompt 2 again.`
- Upload interrupted: retry uses the in-memory blob; leaving the page shows a browser confirm.
- Candidate edits transcript beyond 10%: `Transcript edits are for typos. To change what you said, record again.`
- Candidate pauses profile while a match request is pending: request stays valid; the candidate can still accept.
- Candidate deletes account: profile and pitch removed from decks immediately; active matches show `This candidate left MIYO` to the company; messages kept for the company for 30 days (TBD (to confirm)).
- Admin rejects a pitch that replaced a published one: the old published pitch stays live.

## 11. Analytics events

`pitch_recording_started {method}`, `pitch_take_retaken {prompt}`, `pitch_uploaded {durationSec, sizeMb, method}`, `pitch_submitted`, `pitch_auto_check_failed {failed: []}`, `pitch_reviewed {decision, hoursToReview}`, `pitch_published`, `profile_paused`, `profile_resumed`, `profile_block_saved {block}`, `profile_previewed {mode}`, `company_blocked`, `data_exported`.

## 12. Success metrics

- ≥ 60% of candidates who start recording submit a pitch the same day.
- Median pitch review time ≤ 8 working hours.
- ≥ 85% of submitted pitches approved first time (tells us the prompts are clear).
- Published profiles with strength ≥ 80: ≥ 50%.

## 13. Out of scope

Real face detection, real transcription (adapter only), video editing or filters, multiple published pitches per role, photo upload, public profile pages (the beta is noindex and has no public profiles).

## 14. QA checklist

- [ ] Record 3 prompts with Playwright's fake camera; preview shows a playable video and transcript.
- [ ] Upload of a 75 s file is refused with the exact message.
- [ ] Submit moves profile to `IN_REVIEW`; home shows the review message.
- [ ] Admin `Request changes` with a note: candidate sees the note and `Record again`.
- [ ] Admin approve → candidate publishes → candidate appears in Northbridge's MG-0101 deck if skills fit (use Neha for a data role check, or record as Sameer after onboarding).
- [ ] Pause removes the profile from decks; resume brings it back.
- [ ] `/api/candidate/:id/blind` JSON contains no `lastName`, `email`, `phone`, `linkedinUrl`, `resumeKey` or `org` values.
- [ ] Profile preview toggle shows both views.
- [ ] Strength meter updates after adding a certificate.
- [ ] Screenshots: home (each state), recorder states, preview, profile, preview-as-company.

## 15. Open questions

- Review SLA hours and Saturday coverage: TBD (to confirm).
- Should transcripts be editable at all, or flagged only? Default: typo edits ≤ 10%. TBD (to confirm).
- Message retention after account deletion: TBD (to confirm).
