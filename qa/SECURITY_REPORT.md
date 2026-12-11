# Security report: MIYO beta

Date: 11 Dec 2026 (IST). Scope: the local environment and a local production build only. No test traffic was sent to production or to any other MIYO service, and nothing destructive or load-generating was run against the hosted beta.

## Summary

| Area | Result |
| --- | --- |
| Authentication and sessions | Pass |
| Role and company isolation (IDOR) | Pass, one finding fixed |
| Blind-first privacy | Pass |
| Share links | Pass |
| Unlock ledger under concurrency | Pass |
| Uploads and media | Pass, one hardening fix |
| Payments | Pass, one hardening fix |
| Headers | Pass after adding headers |
| Private beta boundary | Implemented; needs `BETA_ACCESS_CODE` on Vercel |
| Secrets | None in the repo or the outgoing diff |

Automated coverage: `e2e/13-security.spec.ts` (13 tests), `src/server/__tests__/beta-gate.test.ts`, `src/server/__tests__/payments.test.ts`, the blind checks in `e2e/03` and `e2e/07`.

## Findings and fixes

| # | Severity | Finding | Fix |
| --- | --- | --- | --- |
| 1 | Low | A candidate responding to another candidate's match got 409 "no longer pending" instead of 404. No data changed, but the reply hinted that the id existed. | `respondToMatch` returns 404 when the match is not theirs (8139e21) |
| 2 | Low | Certificate uploads accepted any file extension. Files were served as `application/octet-stream`, so not exploitable, but untidy. | PDF/JPG/PNG allowlist, as for verification documents (87fff41) |
| 3 | Low | No `nosniff`, frame or referrer headers. | `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` on every response (87fff41) |
| 4 | Medium | Mock checkout accepted any Luhn-valid card number, so a tester could type a real card. Only the last 4 digits were kept and nothing was charged. | Only the two published test cards are accepted; card fields have autocomplete off (76fe3da) |
| 5 | Low | `/api/beta-access` returned 500 on a non-form body, and the `next` redirect did not reject backslashes. | Graceful redirect and stricter `next` check (d19c124) |
| 6 | Info | Demo logins were open to anyone who found the URL. | Access-code gate in `src/proxy.ts` (86b3540), off until `BETA_ACCESS_CODE` is set |

## What the tests check

- Signed-out calls to private APIs return 401; a forged `miyo_session` cookie returns 401.
- Candidates and recruiters get 403 from admin APIs; candidates get 403 from recruiter APIs.
- A recruiter at Al Noor cannot read Kesari's match, Northbridge's deck, pause Northbridge's role, post in Kesari's chat or open Northbridge's invoice (403/404).
- A candidate cannot accept or decline another candidate's request or download another résumé.
- A recruiter cannot download a résumé before the candidate accepts.
- The blind profile and a live share link never contain the last name, email, phone, LinkedIn, résumé key or employer names.
- A share link stops working once turned off (410); only the owning company can turn it off.
- Parallel match requests never spend more unlocks than the company holds; the balance ends at zero, never below.
- Tampered media signatures return 403.
- Ended sessions and suspended accounts are sent to sign-in with an explanation.

## Configuration review

- Beta database: SQLite file bundled at build and copied to `/tmp` at runtime. The Neon `DATABASE_URL` on the Vercel project is never read by Prisma at runtime (`src/server/runtime.ts`), and the provider is `sqlite`.
- `DEMO_TOOLS_ENABLED` is not set on the hosted beta, so `/api/dev/reset`, `/api/dev/clock` and admin demo tools return 403 there.
- Cookies: `httpOnly`, `sameSite=lax`, `secure` off only on localhost.
- Rate limits are in memory per serverless instance. Good enough for a demo; a shared store would be needed for production.
- No Content-Security-Policy yet. React escapes rendered text and no `dangerouslySetInnerHTML` is used with user content; a CSP is recommended before production.

## Secret scan

The outgoing diff (`git diff origin/beta..HEAD`) was scanned for keys, tokens, private keys and connection strings. `.env.example` contains placeholders only; `.env` and `.env.local` are git-ignored.
