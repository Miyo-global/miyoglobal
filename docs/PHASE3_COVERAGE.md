# Phase 3 page coverage

Generated 17 Dec 2026 from the screenshot sweep of a production build (`next start`) with the sample workspace.
Every route was opened as the persona shown and captured full-page at 320, 390, 768, 1024, 1280, 1440 and 1920 px:
532 screenshots of 76 screens. "Overflow" is the widest horizontal overflow in px across the seven widths;
"Console" counts console errors across all widths (the two 404 screens log the expected 404 response).

Design review: each screen was recomposed by hand for its primary task (see `docs/DESIGN_SYSTEM.md`), not restyled by the
global theme alone. Routes that redirect for this persona are reviewed in code and in their e2e specs, as noted.

## Public and access

| Route | Persona | Lands on | Status | Overflow | Console |
| --- | --- | --- | --- | --- | --- |
| `/beta-access` | anon | `/beta-access` | 200 | 0 | 0 |
| `/` | anon | `/` | 200 | 0 | 0 |
| `/pricing` | anon | `/pricing` | 200 | 0 | 0 |
| `/login` | anon | `/login` | 200 | 0 | 0 |
| `/legal/privacy` | anon | `/legal/privacy` | 200 | 0 | 0 |
| `/legal/terms` | anon | `/legal/terms` | 200 | 0 | 0 |
| `/legal/recruitment-notice` | anon | `/legal/recruitment-notice` | 200 | 0 | 0 |
| `/share/ba5c7af2e3c64874a334e418291f59e6` | anon | `/share/ba5c7af2e3c64874a334e418291f59e6` | 200 | 0 | 0 |
| `/share/expired-or-unknown` | anon | `/share/expired-or-unknown` | 404 | 0 | 7 |
| `/no-such-page` | anon | `/no-such-page` | 404 | 0 | 7 |
| `/dev/components` | anon | `/dev/components` | 200 | 45 | 0 |

## Onboarding and account

| Route | Persona | Lands on | Status | Overflow | Console |
| --- | --- | --- | --- | --- | --- |
| `/account` | anon | `/login` | 200 | 0 | 0 |
| `/onboarding` | cand | `/onboarding` | 200 | 0 | 0 |
| `/onboarding/join-requested` | rec | `/onboarding/join-requested` | 200 | 0 | 0 |

## Candidate

| Route | Persona | Lands on | Status | Overflow | Console |
| --- | --- | --- | --- | --- | --- |
| `/c/home` | cand | `/c/home` | 200 | 0 | 0 |
| `/c/profile` | cand | `/c/profile` | 200 | 0 | 0 |
| `/c/profile/preview` | cand | `/c/profile/preview` | 200 | 0 | 0 |
| `/c/pitch` | cand | `/c/pitch` | 200 | 0 | 0 |
| `/c/pitch/preview` | cand | `/c/pitch` | 200 | 0 | 0 |
| `/c/matches` | cand | `/c/matches` | 200 | 0 | 0 |
| `/c/matches/cmxrif8jt0eh9sp95ik0wmp3e` | cand | `/c/matches/cmxrif8jt0eh9sp95ik0wmp3e` | 200 | 0 | 0 |
| `/c/roles` | cand | `/c/roles` | 200 | 0 | 0 |
| `/c/roles/interested` | cand | `/c/roles/interested` | 200 | 0 | 0 |
| `/c/select` | cand | `/c/select` | 200 | 0 | 0 |
| `/c/assessments` | cand | `/c/assessments` | 200 | 0 | 0 |
| `/c/assessments/interview/start` | cand | `/c/assessments/interview/start` | 200 | 0 | 0 |
| `/c/assessments/cmxrif8hq0dx9sp95dvuh4jhg/start` | cand | `/c/assessments/cmxrif8hq0dx9sp95dvuh4jhg/start` | 200 | 0 | 0 |
| `/c/assessments/cmxrifpze0001spls6fdwf1in/exam` | cand | `/c/assessments/cmxrifpze0001spls6fdwf1in/exam` | 200 | 0 | 0 |
| `/c/assessments/cmxrifq03000gsplsvc52wn68/interview` | cand | `/c/assessments/cmxrifq03000gsplsvc52wn68/interview` | 200 | 0 | 0 |
| `/c/assessments/cmxrif8jf0ec8sp950tv1g0sz/result` | cand | `/c/assessments/cmxrif8jf0ec8sp950tv1g0sz/result` | 200 | 0 | 0 |
| `/c/notifications` | cand | `/c/notifications` | 200 | 0 | 0 |
| `/c/settings` | cand | `/c/settings` | 200 | 0 | 0 |

## Company workspace

| Route | Persona | Lands on | Status | Overflow | Console |
| --- | --- | --- | --- | --- | --- |
| `/r/home` | rec | `/r/home` | 200 | 0 | 0 |
| `/r/select` | rec | `/r/select` | 200 | 0 | 0 |
| `/r/select/cmxrif8kx0en7sp95mg125cvl` | rec | `/r/select/cmxrif8kx0en7sp95mg125cvl` | 200 | 0 | 0 |
| `/r/roles` | rec | `/r/roles` | 200 | 0 | 0 |
| `/r/roles/new` | rec | `/r/roles/new` | 200 | 0 | 0 |
| `/r/roles/cmxrif8il0e57sp95bk2gzkr6` | rec | `/r/roles/cmxrif8il0e57sp95bk2gzkr6` | 200 | 0 | 0 |
| `/r/roles/cmxrif8il0e57sp95bk2gzkr6/edit` | rec | `/r/roles/cmxrif8il0e57sp95bk2gzkr6/edit` | 200 | 0 | 0 |
| `/r/deck/cmxrif8il0e57sp95bk2gzkr6` | rec | `/r/deck/cmxrif8il0e57sp95bk2gzkr6` | 200 | 0 | 0 |
| `/r/shortlist` | rec | `/r/shortlist` | 200 | 0 | 0 |
| `/r/matches` | rec | `/r/matches` | 200 | 0 | 0 |
| `/r/matches/cmxrif8jt0eh9sp95ik0wmp3e` | rec | `/r/matches/cmxrif8jt0eh9sp95ik0wmp3e` | 200 | 0 | 0 |
| `/r/pipeline` | rec | `/r/pipeline` | 200 | 0 | 0 |
| `/r/candidates/cmxrif8j30e9wsp957wx5j3sj` | rec | `/r/candidates/cmxrif8j30e9wsp957wx5j3sj` | 200 | 0 | 0 |
| `/r/company` | rec | `/r/company` | 200 | 0 | 0 |
| `/r/company/verify` | rec | `/r/company/verify` | 200 | 0 | 0 |
| `/r/team` | rec | `/r/team` | 200 | 0 | 0 |
| `/r/billing` | rec | `/r/billing` | 200 | 0 | 0 |
| `/r/billing/checkout/cmxrifq1f001bspls0ia9jmwv` | rec | `/r/billing/checkout/cmxrifq1f001bspls0ia9jmwv` | 200 | 0 | 0 |
| `/r/billing/invoices/MIYO-IN-2026-00001` | rec | `/r/billing/invoices/MIYO-IN-2026-00001` | 200 | 0 | 0 |
| `/r/analytics` | rec | `/r/analytics` | 200 | 0 | 0 |
| `/r/notifications` | rec | `/r/notifications` | 200 | 0 | 0 |
| `/r/home` | rec | `/r/home` | 200 | 0 | 0 |

## MIYO desk

| Route | Persona | Lands on | Status | Overflow | Console |
| --- | --- | --- | --- | --- | --- |
| `/admin` | admin | `/admin` | 200 | 0 | 0 |
| `/admin/analytics` | admin | `/admin/analytics` | 200 | 0 | 0 |
| `/admin/pitches` | admin | `/admin/pitches` | 200 | 0 | 0 |
| `/admin/verification` | admin | `/admin/verification` | 200 | 0 | 0 |
| `/admin/verification/cmxrif8ij0e4qsp953c562mq3` | admin | `/admin/verification/cmxrif8ij0e4qsp953c562mq3` | 200 | 0 | 0 |
| `/admin/assessments` | admin | `/admin/assessments` | 200 | 0 | 0 |
| `/admin/select` | admin | `/admin/select` | 200 | 0 | 0 |
| `/admin/select/cmxrif8qm0rrwsp95cs4yor8s` | admin | `/admin/select/cmxrif8qm0rrwsp95cs4yor8s` | 200 | 0 | 0 |
| `/admin/reports` | admin | `/admin/reports` | 200 | 0 | 0 |
| `/admin/certificates` | admin | `/admin/certificates` | 200 | 0 | 0 |
| `/admin/users` | admin | `/admin/users` | 200 | 0 | 0 |
| `/admin/users/cmxrif8i60e35sp959c3sn2a7` | admin | `/admin/users/cmxrif8i60e35sp959c3sn2a7` | 200 | 0 | 0 |
| `/admin/companies` | admin | `/admin/companies` | 200 | 0 | 0 |
| `/admin/companies/cmxrif8id0e3msp951sy8oc2m` | admin | `/admin/companies/cmxrif8id0e3msp951sy8oc2m` | 200 | 0 | 0 |
| `/admin/roles` | admin | `/admin/roles` | 200 | 0 | 0 |
| `/admin/payments` | admin | `/admin/payments` | 200 | 0 | 0 |
| `/admin/emails` | admin | `/admin/emails` | 200 | 0 | 0 |
| `/admin/privacy` | admin | `/admin/privacy` | 200 | 0 | 0 |
| `/admin/webhooks` | admin | `/admin/webhooks` | 200 | 0 | 0 |
| `/admin/plans` | admin | `/admin/plans` | 200 | 0 | 0 |
| `/admin/audit` | admin | `/admin/audit` | 200 | 0 | 0 |
| `/admin/settings` | admin | `/admin/settings` | 200 | 0 | 0 |

## Notes

- `/account` needs a verified account session and redirects the sample personas to `/login`; its states are covered by `e2e/15-accounts.spec.ts`.
- `/c/pitch/preview` redirects to `/c/pitch` when there is no draft; the preview is exercised in `e2e/03`.
- Verified-workspace variants (pilot billing, pilot ledger, verified desk) are not reachable with sample personas; they were reviewed in code and by `e2e/16-pilot-screens.spec.ts`.
- The only overflow found, `/dev/components` at 320 px (45 px), was fixed after this sweep.
