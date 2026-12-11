# Route coverage

Date: 11 Dec 2026. 68 page routes and 136 API route handlers. Every page is opened by at least one Playwright spec (desktop and mobile projects).

Spec numbers refer to `e2e/NN-*.spec.ts`. 14 is the route sweep; 12 runs axe on the main screens; 13 covers security and system states.

## Public

| Route | Specs |
| --- | --- |
| `/` | 00, 12, 13 |
| `/beta-access` | 14 |
| `/legal/privacy` | 14 |
| `/legal/recruitment-notice` | 14 |
| `/legal/terms` | 14 |
| `/login` | 00, 01, 05, 11, 12, 13 |
| `/pricing` | 00, 12, 13 |
| `/share/[token]` | 13 |

## Onboarding

| Route | Specs |
| --- | --- |
| `/onboarding` | 01, 05, 07, 12 |
| `/onboarding/join-requested` | 05 (join flow) |

## Candidate

| Route | Specs |
| --- | --- |
| `/c/assessments` | 04, 12 |
| `/c/assessments/[id]/exam` | 04 (navigated) |
| `/c/assessments/[id]/interview` | 04 (navigated) |
| `/c/assessments/[id]/result` | 14 |
| `/c/assessments/[id]/start` | 04 |
| `/c/home` | 01, 03, 12, 13 |
| `/c/matches` | 07, 08, 12 |
| `/c/matches/[id]` | 07, 08, 12 |
| `/c/notifications` | 04, 14 |
| `/c/pitch` | 03, 12 |
| `/c/pitch/preview` | 03 (navigated), 14 |
| `/c/profile` | 03, 04, 12, 13 |
| `/c/profile/preview` | 03 |
| `/c/roles` | 07 |
| `/c/roles/interested` | 14 |
| `/c/settings` | 14 |

## Recruiter

| Route | Specs |
| --- | --- |
| `/r/analytics` | 10 |
| `/r/billing` | 10, 12 |
| `/r/billing/checkout/[sessionId]` | 07, 10 (navigated) |
| `/r/billing/invoices/[number]` | 10 |
| `/r/candidates/[id]` | 14 |
| `/r/company` | 05 |
| `/r/company/verify` | 05 |
| `/r/deck/[roleId]` | 07, 12 |
| `/r/home` | 01, 05 |
| `/r/matches` | 08, 12 |
| `/r/matches/[id]` | 08, 12 |
| `/r/notifications` | 14 |
| `/r/pipeline` | 08 |
| `/r/roles` | 05, 06, 12 |
| `/r/roles/[id]` | 05, 06, 12 |
| `/r/roles/[id]/edit` | 05, 06 |
| `/r/roles/new` | 06, 12 |
| `/r/select` | 09 |
| `/r/select/[id]` | 09 |
| `/r/shortlist` | 14 |
| `/r/team` | 10 |

## Admin desk

| Route | Specs |
| --- | --- |
| `/admin` | 01, 03, 04, 05, 08, 09, 10, 11, 12, 13 |
| `/admin/analytics` | 11 |
| `/admin/assessments` | 04, 11 |
| `/admin/audit` | 11 |
| `/admin/certificates` | 11 |
| `/admin/companies` | 11 |
| `/admin/companies/[id]` | 11 |
| `/admin/payments` | 10, 11 |
| `/admin/pitches` | 03, 11 |
| `/admin/plans` | 11 |
| `/admin/reports` | 08, 11 |
| `/admin/roles` | 11 |
| `/admin/select` | 09, 11 |
| `/admin/select/[id]` | 09 |
| `/admin/settings` | 11 |
| `/admin/users` | 11, 13 |
| `/admin/users/[id]` | 11 |
| `/admin/verification` | 05, 11, 12 |
| `/admin/verification/[caseId]` | 05 |
| `/admin/webhooks` | 08, 11 |

## Dev tools (off on hosted beta)

| Route | Specs |
| --- | --- |
| `/dev/components` | 12 |

## System states

| State | How it shows | Spec |
| --- | --- | --- |
| 404 | `not-found.tsx` card, HTTP 404 | 14 |
| 500 | `error.tsx` card with retry | manual (forced error) |
| Access denied | API returns 403; a page in another role's area redirects to the person's own home | 01, 13 |
| Session ended | `/login?reason=expired` banner; client API 401 sends the person back to sign in | 13 |
| Suspended account | `/login?reason=suspended` banner | 13 |
| Offline | app-wide notice while the browser is offline; exam keeps answers locally | 13, 04 |
| Expired or turned-off share link | `/share/[token]` explains who to ask; API 410 | 13 |
| Expired checkout (30 min) | checkout page shows expiry, start again | 10 |
| Private beta | `/beta-access` code gate when `BETA_ACCESS_CODE` is set | manual on production build |
