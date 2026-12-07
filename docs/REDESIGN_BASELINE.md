# Redesign baseline (staging, before v2)

Snapshot of `origin/staging` at `c0aac58`, taken 2026-12-07 before the v2 redesign. Branch: `redesign/staging-v2`.

## Routes

| Route | Source | Notes |
|---|---|---|
| `/` | `src/app/(site)/page.tsx` | Photo hero with rings, marquee, icon cards, auto-fading highlight slider, 3 case cards |
| `/staffing-solutions` | `(site)/staffing-solutions` | Two photo feature rows, 4 icon cards, 4 engagement-model icon cards |
| `/digital-solutions` | `(site)/digital-solutions` | Three photo feature rows, Prime Learning band |
| `/case-studies` | `(site)/case-studies` | Three case cards with metrics |
| `/about` | `(site)/about` | Approach, offices, leadership (monogram cards), compliance strip |
| `/contact` | `(site)/contact` | Contact form to `/api/contact`, two offices |
| `/referrals` | `public/referrals.html` (rewrite) | Static HTML, posts JSON to `/api/referral` |
| `/privacy-policy`, `/terms`, `/disclosure`, `/editorial-policy` | `(site)/*` | Legal |
| `/blog`, `/blog/[slug]`, `/blog/{category,tag,author}/[slug]`, `/blog/page/[n]`, `/blog/search` | `src/app/blog` | Neon-backed blog, OG route per post |
| `/sitemap.xml`, `/pages-sitemap.xml`, `/posts-sitemap.xml`, `/robots.txt`, `/feed.xml`, `/llms.txt` | route handlers | 404 / block-all when `NOINDEX` |
| `/api/contact`, `/api/referral`, `/api/jobs`, `/api/auth/*`, `/api/cron/publish` | route handlers | same-origin, size and DB rate-limit checks |
| `/studio/*` | adm. host only | better-auth CMS (out of scope) |

## Components
`site-header`, `site-footer`, `cookie-bar`, `contact-form`, `highlight-slider` (removed by the beta cherry-pick), `site-effects` (reveal + counters), `google-tag`, `post-card`, `post-view`, `blog-index`, `pager`, `not-found-view`.

## Styling and fonts
Plain CSS: `(site)/site-pages.css` (~20 KB), `blog/site.css`, `blog/blog.css`. Outfit + Fraunces from the Google Fonts runtime stylesheet. No Tailwind.

## Dependencies
next 16.4.4, react 19.3, better-auth, drizzle-orm + pg (Neon), zod 4, tiptap 3 (studio), aws4fetch (R2), sharp. Dev: playwright, vitest, eslint, tsx, drizzle-kit.

## Jobs source
`src/server/jobs.ts` fetches the Apps Script sheet (`REFERRAL_SCRIPT_URL`, `REFERRAL_SCRIPT_SECRET`). Row shape: `jobId, role, location, description, status, priority, createdDate, hmEmail` (hmEmail stripped by `/api/jobs`). Production returned 45 open roles on 2026-12-07; `createdDate` is empty on all of them. Staging has no script env vars, so `/api/jobs` returns 503 there.

## Lighthouse (local production build, mobile preset, empty blog DB)

| Route | Perf | A11y | BP | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| `/` | 92 | 95 | 96 | 69 | 2.9 s | 0 | 90 ms |
| `/staffing-solutions` | 96 | 98 | 96 | 69 | 2.5 s | 0.002 | 110 ms |
| `/case-studies` | 98 | 98 | 96 | 69 | 2.3 s | 0.001 | 50 ms |
| `/about` | 94 | 98 | 96 | 69 | 3.0 s | 0.013 | 60 ms |
| `/contact` | 88 | 98 | 96 | 69 | 2.3 s | 0.203 | 60 ms |
| `/blog` | 98 | 98 | 96 | 69 | 2.3 s | 0.036 | 50 ms |

Before-screenshots (390/768/1440) are in the git-ignored `qa-artifacts/before/`.

## Cherry-pick
`f9a0e7c` from `origin/beta` (manifest, icons, verification tags, sitemap helpers, SEO docs) was cherry-picked; staging's `NOINDEX` guards on robots and sitemaps were kept where they conflicted.
