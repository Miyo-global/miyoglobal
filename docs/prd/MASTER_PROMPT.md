# MASTER PROMPT for Claude Code: build Beta MIYO Global

Paste everything below the line into Claude Code, with the unzipped PRD pack in the project folder.

---

You are building **Beta MIYO Global** (beta.miyoglobal.com): a video-first, swipe-based hiring app for India and the UAE, modelled on Tal (tal.club) and adapted for MIYO Global, a staffing company. The complete spec is in the PRD pack in this folder (`MIYO_Beta_PRDs_2026-12-10.zip`, or its unzipped files). Build the whole app from it, verify it in a real browser, and report back.

## 1. Read first, then plan

1. Unzip the pack if it isn't already unzipped, and put its 16 `.md` files in `docs/prd/` (the zip holds them in a `MIYO_Beta_PRDs/` folder). Read **every** file in full before writing code, in this order: `00_README.md`, `DESIGN_SYSTEM.md`, `TECH_STACK.md`, `DATA_MODEL.md`, `SEED_DATA.md`, `AUTH_QUICK_LOGIN.md`, `PRD_01` to `PRD_08`, `QA_BROWSER_VERIFICATION.md`.
2. Write `docs/BUILD_PLAN.md`: the 14 build steps from `00_README.md`, each with the routes, tables, endpoints and tests it delivers. Keep it updated as a checklist while you work.
3. If two documents disagree: `DESIGN_SYSTEM.md` wins on look and copy; `DATA_MODEL.md` wins on field names; the PRD wins on behaviour. Note every conflict and your choice in the final report. Do not stop to ask questions. Where something is marked **TBD (to confirm)**, use the default the document gives and list it in the report.

## 2. Build

- Follow the **build order** in `00_README.md`, steps 1 to 14. Finish and test each step before starting the next. Work in a new project folder and run `git init` if needed. Commit locally after each step with a clear message.
- Stack exactly as in `TECH_STACK.md`: Next.js (latest stable, App Router), TypeScript strict, Tailwind, Prisma with SQLite by default (Postgres-ready), Zod, Recharts, lucide-react through `src/components/icons.ts`, Vitest, Playwright with axe.
- **Mock adapters are the default** for AI, verification, payments, storage, ATS webhook and notifications. The app must run end to end with **no API keys**. Real providers sit behind the same interfaces and fall back to mock if their key is missing.
- **Seed** exactly what `SEED_DATA.md` lists: plans, admins, recruiters, candidates, companies, roles, verification fixtures, pitches with generated sample videos (`ffmpeg-static`), assessments with a real question bank, swipes, matches, chats, interviews, Select requests, payments, invoices, notifications, reports, audit rows and 60 days of synthetic analytics events. The seed must be idempotent (`npm run db:reset`), and Kesari Fintech must start with exactly 1 unlock left.
- **Quick login** per `AUTH_QUICK_LOGIN.md`: `/login` with one-click cards for each seeded role (`data-testid="quick-login-<seedKey>"`), plus the optional email field and simple account creation. No OTP, no passwords, no OAuth. Signed httpOnly cookie session, role-guarded routes, and a demo banner on every signed-in page.
- Build **every** user story, screen and state (empty, loading, error) in PRD_01 to PRD_08, with the pseudocode implemented as specified: fit score, pay band, unlock ledger (5 free match requests a month on Free Trial, unlimited swiping), 48-hour timers on the demo clock, reliability, trust score and tiers, exam and interview scoring, pro-rated upgrades, GST/VAT and invoices, Select shortlist rules, and the hire webhook signature.
- **Blind-first privacy is a hard rule.** Before a match is accepted, no company-facing API response may contain a candidate's last name, email, phone, LinkedIn, resume key or employer names. Build one serializer for this and use it everywhere.
- Everything must work on a 375 px phone and a 1280 px laptop.

## 3. Design: follow DESIGN_SYSTEM.md strictly

- Brand navy `#0b192f` and gold `#e0b458`, plus the full neutral and semantic palette, as CSS variables mapped into Tailwind. No raw hex in components.
- Fonts from Google Fonts via `next/font`: **Source Serif 4** (headings), **IBM Plex Sans** (body and UI), **IBM Plex Mono** (scores, timers, prices, refs). Use the type scale given. No Inter, Roboto, Poppins or system fonts as visible faces.
- Build the specified components (swipe card, role card, video player, recorder, score card, chat, tables, timer chip, chips and badges, buttons, sheets, demo banner) with every state, and show them on `/dev/components`.
- **It must not look AI-generated.** No purple, violet, indigo or pink. No gradients except the video caption scrim. No glassmorphism or glows. No sparkle, robot, wand, brain or rocket icons. No emoji anywhere. No filler marketing copy. Use the microcopy in DESIGN_SYSTEM §8.3 word for word where the screen exists, and follow the copy rules and banned-word list for all other text. Sentence case, exact numbers, times with IST or GST, Indian number grouping for INR.
- `scripts/design-lint.ts` must enforce DESIGN_SYSTEM §10 and run inside `npm run lint`.

## 4. Verify in the browser, then fix until everything passes

1. Write the unit tests and every Playwright spec in `QA_BROWSER_VERIFICATION.md` (desktop and mobile projects, fake camera flags, DB reset per spec file, console-error and 5xx guards, axe checks, design checks, privacy assertions). Save screenshots for every journey step to `qa/screenshots/<project>/<role>/`.
2. Run `npm run verify` (lint, typecheck, unit tests, production build, Playwright). When anything fails, find the cause, **fix the app** (change a test only if it contradicts a PRD, and say so), and run it again. Repeat until everything passes with zero retries. Never skip, delete or `.only` tests to get to green.
3. Then do the **manual click-through** in section 3 of `QA_BROWSER_VERIFICATION.md`: all 9 journeys, in a real browser (use your browser tool if you have one, otherwise headed Playwright driven step by step), at 375 px and 1280 px. Look at each screen the way a picky designer and a busy recruiter would. Fix anything awkward, broken, slow, off-brand or unclear, then re-run the affected specs and `npm run verify`.
4. Write `qa/QA_REPORT.md` in the exact format given in `QA_BROWSER_VERIFICATION.md` section 4.

## 5. Safety rules

- **Never commit secrets.** Commit only `.env.example`, listing the variable **names** from TECH_STACK §6 with empty or placeholder values. `.env`, `.env.local` and any real keys stay out of git. Don't print secret values in logs or in the report.
- **Never commit a `.claude/` folder.** Add `.claude/` to `.gitignore` before the first commit. Also ignore `storage/`, `public/seed-media/`, `qa/screenshots/`, `qa/playwright-report/` and `*.db`.
- Don't push to any remote, deploy anywhere, or touch any live MIYO site, repo or production environment variable unless I ask you to separately. This build runs locally.
- The app's code must not call real external services. Registries, payments, AI and storage all run through the mocks. Installing npm packages and downloading Google Fonts at build time is fine.

## 6. Final report (reply in chat when done)

Include:
1. **What was built:** one line per PRD and per shared file, plus the route count and table count.
2. **How to run it:** the exact commands (`npm run setup`, `npm run dev`), the URL, and the quick-login accounts by role.
3. **Test results:** unit tests passed; Playwright passed/failed per project and per spec; axe serious and critical counts; `npm run verify` final status.
4. **Manual click-through:** each of the 9 journeys with result, issues found and fixes.
5. **Screenshots:** where they are, and the 10 most useful paths.
6. **Deviations and conflicts:** every place you departed from the PRDs, and why.
7. **TBDs used:** each TBD and the default you applied.
8. **Known issues:** anything still not right, with a suggested fix.

Start now with step 1: read every file in the pack.
