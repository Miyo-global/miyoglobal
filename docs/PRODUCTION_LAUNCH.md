# Production launch checklist (v2 redesign)

Do not run any of this from staging. Production is `main` on the Vercel project `miyoglobal` (www.miyoglobal.com). A cutover is a separate, approved change.

## Before merging to main

- [ ] Manasa signs off the content in `CONTENT_NEEDED.md` (drafted copy, privacy section 2).
- [ ] `staging` is level with `main` (main's Dec 3 SEO fixes merged into staging first) and the PR to main contains only the redesign.
- [ ] Staging-only commits (NOINDEX guards, `ignoreCommand`) are reviewed so nothing staging-specific reaches production config.
- [ ] CI green: lint, check:hex, typecheck, test, build, e2e, Lighthouse budgets.

## Environment (production project)

- [ ] `NEXT_PUBLIC_SHOW_SAMPLE_JOBS` is **unset** (samples are never bundled then).
- [ ] `FORMS_LIVE` unset or `true` (forms are live when not NOINDEX).
- [ ] `REFERRAL_SCRIPT_URL`, `REFERRAL_SCRIPT_SECRET`, ZeptoMail, R2 and `INDEXNOW_KEY`, `CRON_SECRET` present (unchanged).
- [ ] `NEXT_PUBLIC_ENV` unset, `NEXT_PUBLIC_SITE_URL=https://www.miyoglobal.com`.

## Content and data

- [ ] Apply `drizzle/0003_cms.sql` (Site content tables) to the production database, with 0001 and 0002.
- [ ] Set the same `CMS_REVALIDATE_SECRET` on both Vercel projects, then switch on promotion on staging (docs/CMS.md) and promote the staging Site content.
- [ ] Remove any remaining Sample content that real content has replaced.

## After deploy

- [ ] `curl -sI https://www.miyoglobal.com` has no `x-robots-tag`; `/robots.txt` allows and lists the sitemap.
- [ ] `/sitemap.xml` lists pages and posts children; each child returns 200.
- [ ] Spot-check redirects from `docs/REDIRECTS.md` (`.html` URLs).
- [ ] `/referrals` lists the live sheet roles and a test referral reaches the sheet.
- [ ] Submit `https://www.miyoglobal.com/sitemap.xml` in Google Search Console and Bing Webmaster Tools. IndexNow pings run from production only.
- [ ] Send one live test of each form (contact, brief, referral) and confirm delivery.
- [ ] Rich Results Test on home, one service page, About.

## Rollback

Promote the previous production deployment in Vercel (instant), then revert the merge commit on `main` in a PR.
