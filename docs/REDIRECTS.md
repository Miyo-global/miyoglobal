# Redirects and status codes

Every URL the old site served keeps working. Permanent redirects live in `next.config.ts` (`redirects()`); status rules for job URLs live in `src/proxy.ts`.

## Permanent redirects (308)

| From | To | Why |
|---|---|---|
| `/index.html` | `/` | Legacy static site |
| `/blogs`, `/blogs/*` | `/blog`, `/blog/*` | Legacy blog path |
| `/{digital-solutions,case-studies,referrals,about,contact,privacy-policy,editorial-policy,terms,disclosure}.html` | `/{page}` | Legacy static URLs |

## Pages that stay at their URL

Every production URL keeps its path: `/`, `/staffing-solutions`, `/digital-solutions`, `/case-studies`, `/referrals`, `/about`, `/contact`, the four legal pages, `/blog/*` and `/studio`. `/referrals` is now an App Router page (the static `public/referrals.html` and its rewrite are gone; `/referrals.html` still 308s to `/referrals`).
