# Redirects and status codes

Every URL the old site served keeps working. Permanent redirects live in `next.config.ts` (`redirects()`); status rules for job URLs live in `src/proxy.ts`.

## Permanent redirects (308)

| From | To | Why |
|---|---|---|
| `/index.html` | `/` | Legacy static site |
| `/staffing-solutions` | `/employers` | v2 IA: the employer hub replaces the staffing page |
| `/staffing-solutions.html` | `/employers` | Legacy static URL, one hop |
| `/blogs`, `/blogs/*` | `/blog`, `/blog/*` | Legacy blog path |
| `/{digital-solutions,case-studies,referrals,about,contact,privacy-policy,editorial-policy,terms,disclosure}.html` | `/{page}` | Legacy static URLs |

## Pages that stay at their URL

`/digital-solutions`, `/case-studies`, `/about`, `/contact`, `/referrals`, the four legal pages, `/blog/*` and `/studio` keep their paths. `/referrals` is still served from `public/referrals.html` through a rewrite.

## Client-side only

`/contact#hire` cannot be redirected on the server (fragments never reach it). The contact page opens the "Hire talent" tab when the fragment is `#hire`, and the employer pages link to `/employers/request-talent` directly.

## Job URLs (`src/proxy.ts`)

| Case | Status |
|---|---|
| Open role | 200 |
| Real reference format (`-dm123` suffix) but no longer open | 410 Gone, with similar roles |
| Any other unknown `/jobs/{slug}` | 404 |

The open-slug list is cached in memory for 5 minutes (1 minute after a failed sheet fetch). When the sheet is unreachable the proxy lets the request through rather than sending a false 410.
