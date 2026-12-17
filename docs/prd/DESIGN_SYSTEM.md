> **Superseded on 17 Dec 2026 for visual design.** Typography, colour, spacing and component styling now follow `docs/DESIGN_SYSTEM.md` (Manrope and DM Sans, Phase 3). The copy rules, microcopy and banned-word list in this file still apply where `docs/DESIGN_SYSTEM.md` does not replace them.

# DESIGN_SYSTEM.md: Beta MIYO Global

Version 1.0 · 10 Dec 2026 · Owner: Product (MIYO Global)

This file is binding. If a PRD and this file disagree on how something looks or reads, this file wins. If something is not covered here, pick the plainest option that fits the rules below and note it in the build report.

The product should feel like a well-run staffing desk: calm, exact, a little editorial. Think of a printed shortlist from a good search firm, not a consumer social app and not a template "AI startup" landing page.

---

## 1. Principles

1. **Evidence first.** Every screen leads with the thing a person decides on: the pitch, the score, the pay band, the deadline. Decoration comes last or not at all.
2. **Quiet surfaces, one accent.** Navy carries structure. Gold marks the one thing that matters on a screen (the primary decision, a verified badge, a live timer). If two things on one screen are gold, one of them is wrong.
3. **Numbers are type, not graphics.** Scores, timers, prices and counts are set in the mono face with tabular figures. No gauges with gradients, no confetti, no glowing rings.
4. **Say the specific thing.** Copy names the role, the company, the hour count, the rupee amount. It never describes the product in the abstract.
5. **Same rules on a phone.** Every screen is built mobile-first at 375 px and scales up to 1440 px. Candidates mostly use phones; recruiters mostly use laptops.

---

## 2. Colour

All colours are CSS variables on `:root` and mapped into Tailwind (`theme.extend.colors`). Never hard-code a hex in a component.

### 2.1 Brand

| Token | Hex | Use |
|---|---|---|
| `navy-950` | `#060f1d` | Video letterbox, deepest overlays |
| `navy-900` | `#0b192f` | **Brand navy.** App header, primary buttons, headings on light |
| `navy-800` | `#13284a` | Hover on primary, sidebar active row |
| `navy-700` | `#1d3a66` | Focus ring on dark, secondary chart series |
| `navy-600` | `#2b5088` | Links on light, info text |
| `navy-500` | `#4a6fa5` | Chart series 3, disabled-on-dark text |
| `navy-300` | `#9fb3cf` | Borders on dark, muted text on navy |
| `navy-100` | `#e3e9f2` | Selected row on light, info background |
| `navy-50` | `#f2f5f9` | Alternate table rows |
| `gold-700` | `#9c7628` | **Gold as text on light backgrounds** (passes 4.5:1 on white) |
| `gold-600` | `#c79a3c` | Hover on gold buttons, gold borders on light |
| `gold-500` | `#e0b458` | **Brand gold.** Accent button fill, verified badge, live timer, focus ring on light |
| `gold-300` | `#eed39a` | Gold border on navy |
| `gold-100` | `#f9eed6` | "Trusted" tier background, highlight row |
| `gold-50` | `#fdf8ec` | Gold tint panels (Select shortlist header) |

### 2.2 Neutrals ("paper and ink", slightly warm, never blue-grey)

| Token | Hex | Use |
|---|---|---|
| `paper` | `#f8f7f4` | App background |
| `white` | `#ffffff` | Cards, inputs, tables |
| `stone-100` | `#efede8` | Hover on white rows, skeleton base |
| `stone-200` | `#e2dfd8` | Hairline borders, dividers |
| `stone-300` | `#cbc7be` | Input borders |
| `stone-400` | `#a39e94` | Placeholder text, disabled icons |
| `stone-500` | `#7a756c` | Secondary text (min size 14 px) |
| `stone-600` | `#5c5850` | Body text secondary |
| `stone-700` | `#44413b` | Body text |
| `stone-800` | `#2c2a26` | Strong body text |
| `ink` | `#1a1916` | Headings when not navy |

### 2.3 Semantic

| Token | Text | Background | Border | Use |
|---|---|---|---|---|
| success | `#1f7a4d` | `#e6f4ec` | `#a8d5bc` | Verified, accepted, payment succeeded, In-Band |
| warning | `#9a5b00` | `#fdf1dc` | `#f0cf91` | Stretch pay band, timer under 12 h, manual review |
| danger | `#b42318` | `#fdecea` | `#f3b4ae` | Errors, expired, Out-of-Band, failed payment |
| info | `#2b5088` | `#e8eef7` | `#b9c9e2` | Neutral notices, "in review" |

### 2.4 Rules

- Gold is never used as text on white or paper. Use `gold-700` for gold-coloured text on light surfaces.
- Text contrast: 4.5:1 minimum for body, 3:1 for 18 px+ headings and icons. Check with axe in QA.
- Charts: series order is `navy-900`, `gold-500`, `navy-500`, `stone-400`, `success`. No rainbow palettes.
- **Banned:** purple, violet, indigo, fuchsia, pink, teal-to-blue gradients, any multi-stop gradient on buttons, cards or backgrounds, glassmorphism blur panels, neon glows, dark-mode-only "hacker" looks. The only allowed gradient is a single-colour scrim on video (`navy-950` at 0% to 70% opacity) so captions stay legible.

---

## 3. Typography

All three families come from Google Fonts via `next/font/google` (self-hosted at build time, `display: swap`).

| Role | Family | Weights | Why |
|---|---|---|---|
| Display and headings | **Source Serif 4** (optical size axis on) | 600, 700 | Editorial and trustworthy; reads like a printed shortlist. Distinct from the usual geometric-sans SaaS look |
| Body and UI | **IBM Plex Sans** | 400, 500, 600 | Clear at small sizes, slightly technical, works for dense recruiter tables |
| Numbers, scores, timers, codes | **IBM Plex Mono** | 500 | Tabular figures for scores (94), timers (38h 12m), prices (₹12,500), refs (MG-0142), GSTINs |

Do not use Inter, Roboto, Poppins, Montserrat, Space Grotesk or system-ui as a visible face.

### 3.1 Type scale (rem at 16 px root)

| Token | Size / line height | Family, weight | Tracking | Use |
|---|---|---|---|---|
| `display-xl` | 56 / 60 (mobile 40 / 44) | Serif 700 | -0.02em | Landing hero only |
| `display-lg` | 40 / 46 (mobile 32 / 38) | Serif 700 | -0.015em | Page titles on marketing and empty states |
| `h1` | 32 / 38 (mobile 26 / 32) | Serif 600 | -0.01em | App page titles ("Your deck: Senior React Developer") |
| `h2` | 24 / 30 | Serif 600 | -0.005em | Section titles |
| `h3` | 18 / 26 | Sans 600 | 0 | Card titles, table group headings |
| `body-lg` | 18 / 28 | Sans 400 | 0 | Pitch quote on cards, onboarding intros |
| `body` | 16 / 24 | Sans 400 | 0 | Default |
| `body-sm` | 14 / 20 | Sans 400 | 0 | Table cells, helper text |
| `label` | 13 / 16 | Sans 500 | 0.02em | Form labels, chip text |
| `overline` | 12 / 16 | Sans 600, uppercase | 0.08em | Section kickers ("MATCH REQUEST", "MIYO SELECT") |
| `mono-lg` | 32 / 36 | Mono 500 | -0.01em | Score on score card, big timer |
| `mono` | 14 / 20 | Mono 500 | 0 | Inline numbers, refs, prices in tables |

Rules: enable `font-variant-numeric: tabular-nums` on all mono text and table number columns. Max line length 68 characters for paragraphs. Never set body text below 14 px. Never centre more than two lines of text.

---

## 4. Space, layout, radii, elevation

- **Spacing scale (px):** 0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96. Use Tailwind's 4-px scale; do not invent in-between values.
- **Layout:** candidate app is a single column, max width 480 px, bottom tab bar on mobile (Home, Pitch, Matches, Profile). Recruiter and admin apps use a left sidebar (240 px, collapses to icons at < 1024 px, becomes a top bar with a menu sheet at < 768 px) and a content area max 1200 px.
- **Grid:** 12 columns, 24 px gutters on desktop, 16 px on mobile.
- **Radii:** `sm` 4 px (chips, inputs), `md` 8 px (buttons, small cards), `lg` 12 px (cards, modals), `xl` 20 px (swipe card and video player only), `full` (avatars, timers). Nothing rounder.
- **Borders:** 1 px `stone-200` on white cards. Cards on paper use a border, not a heavy shadow.
- **Shadows:**
  - `shadow-1`: `0 1px 2px rgba(11,25,47,0.06)` for cards and inputs on focus.
  - `shadow-2`: `0 4px 12px rgba(11,25,47,0.08)` for dropdowns and popovers.
  - `shadow-3`: `0 12px 32px rgba(11,25,47,0.14)` for the swipe card on top of the stack and modals.
  - No coloured shadows, no glows.
- **Focus:** 2 px ring, `gold-500` on light surfaces and `gold-300` on navy, 2 px offset. Always visible on keyboard focus (`:focus-visible`).

---

## 5. Motion

| Token | Duration | Easing | Use |
|---|---|---|---|
| `fast` | 120 ms | `cubic-bezier(0.2, 0, 0, 1)` | Hover, press, chip toggle |
| `base` | 200 ms | `cubic-bezier(0.2, 0, 0, 1)` | Dropdowns, tabs, toasts in |
| `slow` | 320 ms | `cubic-bezier(0.3, 0, 0, 1)` | Sheets, modals, swipe card exit |

- Swipe card follows the pointer 1:1, rotates up to 8° at 160 px horizontal drag, commits at 120 px or a flick faster than 0.5 px/ms, otherwise springs back in 200 ms.
- No bouncing, no confetti, no parallax, no typewriter text, no shimmering "AI thinking" effects. Loading uses skeletons in `stone-100` with a 1.2 s opacity pulse (0.6 to 1).
- `prefers-reduced-motion: reduce`: no rotation, no drag follow animation (card fades out in 120 ms), no pulses.

---

## 6. Iconography and imagery

- Icon set: **lucide-react**, 1.5 px stroke, 20 px default, 16 px in chips. Allowed icons are listed in `src/components/icons.ts` and imported only from there.
- **Banned icons:** `Sparkles`, `Sparkle`, `Bot`, `BrainCircuit`, `Brain`, `Wand`, `Wand2`, `WandSparkles`, `Stars`, `Rocket`, `Zap` used as decoration, `PartyPopper`. AI features are labelled in words ("AI interview", "Scored by AI, reviewed by MIYO"), not with a sparkle or robot.
- **No emoji anywhere in the UI**, including toasts, empty states, seed chat messages and notifications.
- No stock photos, no 3D blobs, no illustrated people. Empty states use a short line of text, one plain lucide icon at 32 px in `stone-400`, and one action.
- Candidate avatars before a match: a navy square with the first initial in Serif 600 gold-300. After a match: same, with full name beside it. No photo upload in the beta.
- Company logos: seeded as simple monogram SVGs (two letters, navy on white). No fake brand logos.

---

## 7. Components

Build these in `src/components/ui/` first (PRD build step 2). Every component has a Storybook-free demo page at `/dev/components` (dev only) showing all states. QA screenshots this page.

### 7.1 Buttons

| Variant | Fill / text | Use |
|---|---|---|
| `primary` | navy-900 / white; hover navy-800 | Main action on light surfaces ("Save role", "Submit for review") |
| `accent` | gold-500 / navy-900; hover gold-600 | The single decisive action per screen ("Request match", "Accept match", "Pay ₹14,750") |
| `secondary` | white / navy-900, 1 px stone-300 border | Secondary ("Preview", "Back") |
| `ghost` | transparent / navy-900 | Tertiary, table row actions |
| `danger` | white / danger text, danger border; confirm step fills danger | Destructive ("Decline", "Reject company") |

Sizes: `sm` 32 px, `md` 40 px, `lg` 48 px (mobile primary actions are `lg`, full width). Loading state replaces the label with a 16 px spinner plus the same label in `sr-only`; width stays fixed. Disabled: 40% opacity, `cursor-not-allowed`, and a tooltip saying why ("Verify your company to request matches").

### 7.2 Inputs

Label above (label token), input 40 px, `stone-300` border, `sm` radius, helper text below in body-sm stone-600. Error: border danger, helper text replaced by the error in danger text, plus `aria-invalid` and `aria-describedby`. Currency inputs show a fixed prefix (`₹` or `AED`) in mono. GSTIN, PAN, CIN inputs are mono, uppercase, with format hints ("15 characters, e.g. 36AABCN1234F1Z5").

### 7.3 Chips and badges

- **Pay-band chip:** `In-Band` (success colours), `Stretch` (warning), `Out-of-Band` (danger). Label token, `sm` radius, 24 px tall.
- **Verified skill badge:** skill name + small check icon; `gold-100` background, `gold-700` text, `gold-300` border. Source is in the tooltip ("Exam 91 · 3 Dec 2026" or "Checked by MIYO desk").
- **Trust tier badge:** Basic (stone outline), Verified (navy-900 fill, white text, check icon), Trusted (gold-500 fill, navy-900 text, shield-check icon).
- **Status chips** for roles, matches, payments, verification: neutral outline with a 6 px status dot in the semantic colour.

### 7.4 Swipe card (company deck)

- Size: full width up to 400 px on mobile, 420 × 640 px on desktop, radius `xl`, `shadow-3` on the top card. Next two cards peek behind at 96% and 92% scale, offset 8 px.
- Layout, top to bottom:
  1. Video area, 9:16 on mobile and 4:5 on desktop, `navy-950` letterbox, poster frame first, captions on by default. Watermark bottom-left: `Viewed by {Company display name} · {date}` in 11 px mono at 60% white.
  2. Overlay top-left: duration chip (`0:58`, mono). Top-right: fit score in a 48 px circle, navy-900 fill, white mono number, gold-500 1.5 px ring. No gradient ring.
  3. Name line: `Ananya R.` (Serif 600, 22 px) and `Senior React Developer · Hyderabad` (body-sm).
  4. Pitch quote: one sentence from the transcript, body-lg, max two lines, with a 2 px gold-500 left rule.
  5. Chip row: pay-band chip, notice (`30 days notice`), years (`6 yrs`), up to three verified skill badges, `+2` overflow.
  6. "Why this score" line: three criteria, e.g. `React verified · In budget · Hyderabad`.
- Actions (fixed below the card): `Pass` (secondary, X icon), `Shortlist` (secondary, bookmark icon), `Request match` (accent, shows `1 unlock` sub-label and the remaining count `4 left this month`).
- Keyboard: `←` pass, `→` shortlist, `Enter` request match, `Space` play/pause, `i` open full profile. Shortcuts shown in a `?` popover.
- Gesture: drag left = pass, drag right = shortlist. Request match is never a gesture; it is always a deliberate button press with a confirm sheet when unlocks are being spent.
- Tint while dragging: left shows a `PASS` stamp in stone-700 outline; right shows `SHORTLIST` in navy outline. Stamps are text, not emoji.

### 7.5 Role card (candidate deck)

Same frame as 7.4 but no video: company monogram, company display name with trust tier badge and `Reliability 92%` (mono), role title (Serif 600), city and work mode, pay band (exact range is shown to candidates, e.g. `₹24–32 LPA`), required skills with the candidate's matching ones in gold badges, notice limit, two-line role summary. Actions: `Not for me` and `Interested`. Drag left and right mirror them.

### 7.6 Video player

Custom controls over native `<video>`: play/pause, scrubber (navy-300 track, gold-500 progress), time in mono, captions toggle (on by default), playback speed (1×, 1.25×, 1.5×), full screen. Right-click and download disabled (`controlsList="nodownload"`, `disablePictureInPicture`). Shows a watermark layer (7.4). Loading: poster with a 24 px spinner. Error: `This pitch could not load. Try again` with a retry button. Transcript drawer below on the full profile, with timestamps that seek the video.

### 7.7 Recorder

Three-step prompt rail (1 · A recent win, 2 · Your stack, 3 · When you can start), 20-second countdown per prompt in mono, a thin gold progress bar, red recording dot (danger colour) with the text `Recording`. Buttons: `Start`, `Stop`, `Retake this prompt`, `Use this take`. Camera permission denied state: plain explanation with the browser's steps and an `Upload a video instead` fallback.

### 7.8 Score card

Used for the AI interview and exams, on the candidate's results page and on the company's full profile.

- Header: overline `AI INTERVIEW` or `SKILL EXAM · REACT`, date taken, and `Scored by AI · Reviewed by MIYO` or `Scored by AI · Not yet reviewed`.
- Big score in `mono-lg` out of 100, with a plain verdict word: 85+ `Strong`, 70–84 `Solid`, 50–69 `Mixed`, under 50 `Needs work`. No colour-coded red for low scores on the candidate's own view; use stone.
- Rubric table: criterion, score 1–5 as five 8 px squares (filled navy-900, empty stone-200), and one sentence of evidence quoted from the transcript.
- Footer: `Integrity: no flags` or `Integrity: 1 flag sent for human review` (warning chip), plus `Request a human review` link on the candidate's view.

### 7.9 Chat

- Thread list: company or candidate name, role, last message preview, time (mono), unread dot (gold-500), and the 48-hour timer chip if a reply is due.
- Thread: messages from me right-aligned on navy-900 with white text, from the other side left-aligned on white with stone-200 border, radius `lg` with the tail corner `sm`. System messages centred in body-sm stone-600 ("Match made on 10 Dec, 14:20 IST. Reply by 12 Dec, 14:20 IST.").
- Composer: textarea that grows to 5 lines, `Send` (primary), attach-video-question (company only, Growth plan and up), propose-interview button.
- Timer banner at top when a first reply is due: `38h 12m left to reply` in mono with a warning background under 12 hours.

### 7.10 Tables (recruiter pipeline, admin)

- Header row: label token, stone-600, uppercase off, sticky on scroll, 40 px.
- Rows: 52 px, body-sm, hairline stone-200 separators, hover stone-100, selected navy-100. Number columns right-aligned in mono.
- Toolbar: search input, filter chips, a "Columns" menu on admin tables, result count (`124 companies`).
- Empty: one sentence plus one action, inside the table frame. Loading: 6 skeleton rows. Error: inline banner with `Retry`.
- Pagination: 25 rows, `Previous` and `Next`, `1–25 of 124` in mono.

### 7.11 Timer chip

Mono, `full` radius, clock icon. Over 12 h: neutral outline. Under 12 h: warning. Expired: danger, text `Expired`. Updates every 60 s; under 1 h updates every second.

### 7.12 Toasts, banners, modals

- Toasts bottom-centre on mobile, bottom-right on desktop, 4 s, one at a time, plain sentence ("Role saved as draft."). Errors stay until dismissed.
- Page banners for persistent state ("Your company is in manual review. You can draft roles; match requests open after approval.").
- Modals and sheets: title (h2), one paragraph, max two buttons. Confirm sheets for spending money or unlocks state the exact cost: "Request a match with Ananya R.? This uses 1 of your 4 remaining unlocks."

### 7.13 Demo banner

A 32 px strip at the very top of every authenticated page: navy-950 background, navy-300 text: `Demo build · sample data · signed in as Kavya Reddy (Recruiter, Northbridge Systems) · Switch account`. Mono for the role label.

---

## 8. Copy rules

Write like a senior recruiter talking to a busy person. Short sentences. Concrete nouns. Numbers instead of adjectives.

### 8.1 Rules

1. Name the thing: role title, company, person, hours, amount. "Reply to Kesari Fintech by 12 Dec, 18:00 IST", not "You have a pending action".
2. Sentence case everywhere (buttons, titles, menu items). No Title Case, no ALL CAPS except the overline token.
3. Buttons are verbs plus object: `Request match`, `Submit for review`, `Pay ₹14,750`, `Accept match`. Never `Submit`, `OK`, `Continue` on its own if a clearer verb exists.
4. Errors say what happened and what to do: "That GSTIN has 14 characters. It needs 15." Never "Oops", "Uh-oh", "Something went wrong" without a next step.
5. Empty states say why it is empty and give one action.
6. Money is exact and includes tax status: `₹12,500 / month + 18% GST`, `AED 549 / month + 5% VAT`.
7. Times show the zone: `14:20 IST`, `13:50 GST (UAE)`. Dates as `10 Dec 2026`.
8. AI is described by what it did: "Scored by AI from your answers. A MIYO recruiter can review it." Never "AI-powered", "intelligent", "smart".
9. Indian number formatting for INR (`₹1,25,000` for amounts over 99,999; salaries as `₹28 LPA`). Western grouping for AED (`AED 22,000 / month`).
10. No exclamation marks except in a direct quote from a person.

### 8.2 Banned words and phrases

`seamless`, `seamlessly`, `effortless`, `unlock the power`, `unlock your potential`, `revolutionize`, `revolutionary`, `game-changer`, `game-changing`, `cutting-edge`, `next-gen`, `supercharge`, `elevate`, `empower`, `leverage` (as a verb), `delve`, `harness`, `journey` (except the candidate's "My journey" profile block, which is a named field), `magic`, `magical`, `AI-powered`, `powered by AI`, `smart matching`, `world-class`, `best-in-class`, `robust`, `Oops`, `Whoops`, `Let's get started!`, `Welcome aboard`, `in today's fast-paced world`.

Note: "unlock" is a product term (one match request = one unlock) and is allowed on its own.

### 8.3 Microcopy examples (use these verbatim where the screen exists)

| Place | Write | Not |
|---|---|---|
| Login heading | `Sign in to the MIYO beta` | `Welcome back!` |
| Login helper | `Demo build. Pick an account to sign in as that person. No password needed.` | `Experience the future of hiring` |
| Candidate home, no pitch yet | `Record your 60-second pitch. Companies see it before your name.` | `Let's create your amazing profile!` |
| Pitch submitted | `Sent to the MIYO desk. We review pitches within one working day, usually by 18:00 IST.` | `Your video is being processed by our AI` |
| Pitch changes requested | `Divya from the MIYO desk asked for a retake: "Audio drops at 0:41. Please record prompt 2 again."` | `Your submission needs attention` |
| Deck empty | `You've seen every published candidate who fits Senior React Developer. Widen the pay band or add a city to see more.` | `No more cards! Check back later.` |
| Request match confirm | `Request a match with Ananya R.? This uses 1 of your 4 remaining unlocks. She has 48 hours to accept.` | `Are you sure?` |
| Out of unlocks | `You've used all 5 free unlocks for December. Buy one for ₹350 or move to Growth for 50 a month.` | `Upgrade to unlock unlimited potential` |
| Match request to candidate | `Northbridge Systems wants to talk about Senior React Developer, ₹24–32 LPA, Hyderabad (hybrid). Accept by 12 Dec, 14:20 IST to share your name and contact.` | `You have a new match!` |
| Match accepted, company side | `Ananya Rao accepted. Send your first message by 12 Dec, 14:20 IST to keep your Reliability score.` | `It's a match!` |
| Reliability explainer | `Share of matches where this company replied within 48 hours, last 90 days.` | `Our trust algorithm` |
| GSTIN error | `We couldn't find 36AABCN1234F1Z9 on the GST register. Check the last three characters.` | `Invalid input` |
| Manual review banner | `A MIYO reviewer is checking your registration. The legal name on your GSTIN doesn't match the name you entered. Expect an answer within one working day.` | `Verification pending` |
| AI interview intro | `Five questions about your work, answered on video. About 15 minutes. Scored by AI from your answers. You can ask for a human review of the score.` | `Meet your AI interviewer!` |
| Exam retake locked | `You can retake the React exam from 9 Jan 2027.` | `Retake unavailable` |
| Select request sent | `Request received for Cloud Architect. Divya Menon from the MIYO desk will call you by tomorrow 13:00 IST. Shortlist due 17 Dec.` | `Our experts are on it!` |
| Payment success | `Paid ₹14,750 (₹12,500 + ₹2,250 GST). Invoice MIYO-IN-2026-00041 is in Billing.` | `Payment successful!` |
| Payment failed | `The bank declined the card ending 0002. No money was taken. Try another card or UPI.` | `Payment error` |
| Generic server error | `We couldn't save that. Your changes are still on this page. Try again.` | `Something went wrong` |

---

## 9. Accessibility

- WCAG 2.2 AA. axe-core runs on every key page in QA with zero serious or critical violations.
- Every swipe action has a button and a keyboard shortcut; gestures are never the only way.
- Videos have captions on by default and a transcript.
- Timers announce changes politely (`aria-live="polite"`) only at 24 h, 12 h, 1 h and expiry, not every second.
- Touch targets at least 44 × 44 px.
- Forms work without a mouse; error summary at the top of long forms links to each field.

---

## 10. Design lint (enforced in CI and in QA)

`scripts/design-lint.ts` fails the build if it finds, in `src/`:

1. Any of the banned words in section 8.2 inside JSX text or string literals (case-insensitive, whole word or phrase).
2. Emoji characters (Unicode `\p{Extended_Pictographic}`) in `.tsx`, `.ts` or seed files.
3. Tailwind classes containing `purple`, `violet`, `indigo`, `fuchsia`, `pink`, or `bg-gradient-to` / `bg-linear-to` anywhere except the allowed video scrim component `VideoScrim.tsx`.
4. Imports of banned lucide icons (section 6) or any lucide import outside `src/components/icons.ts`.
5. Font families other than the three in section 3.
6. Raw hex colours in components (`#[0-9a-f]{3,8}` outside `globals.css` and `tailwind.config`).
