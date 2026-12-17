# Paid-pilot setup checklist (names only, no values)

Audited 17 Dec 2026 against the code on `feat/complete-ui-revamp` and the variable names on the Vercel
project `miyoglobal-beta` (production environment). No values were read. Nothing below has been changed on
Vercel; every step is a manual action for the MIYO team.

## 1. The naming mismatch

The app reads `ACCOUNT_AUTH_SECRET` and `ACCOUNT_BASE_URL` (`src/server/accounts/config.ts`,
`src/server/accounts/auth.ts`, email links in `src/server/email/templates.ts`). Nothing in the code reads
`BETTER_AUTH_SECRET` or `BETTER_AUTH_URL`, which are the names set on Vercel. Better Auth is configured
explicitly from the `ACCOUNT_*` names, so the existing values are ignored and verified sign-in stays closed.

Do not copy the old values across. `BETTER_AUTH_SECRET` may be shared with another MIYO project; a secret must
not be reused between environments. Instead:

1. Generate a new random value of at least 32 characters for `ACCOUNT_AUTH_SECRET` (for example
   `openssl rand -base64 48`). It must differ from `SESSION_SECRET`.
2. Set `ACCOUNT_BASE_URL` to `https://beta.miyoglobal.com` (exact origin, no trailing slash).
3. After the new names work, delete `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` from the project so nobody
   mistakes them for live settings.

## 2. Variables the code needs, and their state on Vercel

| Name | Read in | Needed for | On Vercel |
| --- | --- | --- | --- |
| `ACCOUNTS_ENABLED` | accounts/config.ts | Opens verified sign-in (`true`) | Missing |
| `ACCOUNT_AUTH_SECRET` | accounts/config.ts, auth.ts | Signs account sessions (32+ chars) | Missing (only `BETTER_AUTH_SECRET`) |
| `ACCOUNT_BASE_URL` | accounts/config.ts, auth.ts, email/templates.ts | Callback origin and email links | Missing (only `BETTER_AUTH_URL`) |
| `MAIL_TRANSPORT` | accounts/config.ts | `zeptomail` on a host (`sink` is refused off a local machine) | Missing |
| `ZEPTOMAIL_API_URL` | accounts/config.ts, email/index.ts | Mail API endpoint | Missing |
| `ZEPTOMAIL_API_TOKEN` | accounts/config.ts, email/index.ts | Mail API key | Missing |
| `EMAIL_FROM_ADDRESS` | accounts/config.ts, email/index.ts | Sender address (domain verified in ZeptoMail) | Present |
| `EMAIL_FROM_NAME` | email/index.ts | Sender name (defaults to "MIYO Global") | Missing (optional) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | accounts/config.ts, auth.ts | Google sign-in (optional) | Present; callback must be registered |
| `X_CLIENT_ID`, `X_CLIENT_SECRET` | accounts/config.ts, auth.ts | X sign-in (optional) | Missing |
| `PILOT_OPERATIONS_ENABLED` | services/pilot-payments.ts | Lets the verified desk record invoices, receipts, refunds | Missing (keep off until seller details are approved) |
| `CRON_SECRET` | api/cron/tick/route.ts | Protects the daily job (mail retries, Select reminders, expiry) | Missing |
| `BETA_DATABASE_URL`, `BETA_DIRECT_URL` | runtime.ts, build | Shared Postgres; also required for verified sign-in and stores uploads | Present |
| `SESSION_SECRET`, `DEMO_LOGIN_ENABLED`, `BETA_ACCESS_CODE`, `NEXT_PUBLIC_ENV`, `NEXT_PUBLIC_SITE_URL` | various | Sample workspace, gate, branch guard | Present |

Present on Vercel but not read by this app: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `DATABASE_URL`,
`DATABASE_URL_UNPOOLED`, `R2_ACCOUNT_ID`, `R2_PUBLIC_BUCKET`, `NEXT_PUBLIC_ADMIN_URL`. Confirm where they came
from. If `DATABASE_URL` points at a production database, remove it from the beta project: the beta must only
know its own database.

Verified sign-in opens only when `ACCOUNTS_ENABLED=true`, `ACCOUNT_AUTH_SECRET` (32+), `ACCOUNT_BASE_URL`, a
working mail transport (`MAIL_TRANSPORT=zeptomail` plus `ZEPTOMAIL_API_URL`, `ZEPTOMAIL_API_TOKEN`,
`EMAIL_FROM_ADDRESS`) and `BETA_DATABASE_URL` are all present. Anything missing keeps it closed; the server log
names what is missing (`accountsMissing()`), the public page never does.

## 3. Setup order

1. ZeptoMail: verify the sending domain, create an API token, note the API URL for the account's region.
2. Vercel (`miyoglobal-beta`, Production): add `ACCOUNT_AUTH_SECRET` (new), `ACCOUNT_BASE_URL`,
   `MAIL_TRANSPORT=zeptomail`, `ZEPTOMAIL_API_URL`, `ZEPTOMAIL_API_TOKEN`, `EMAIL_FROM_NAME`, `CRON_SECRET`
   (new, 32+ chars). Leave `ACCOUNTS_ENABLED` and `PILOT_OPERATIONS_ENABLED` unset for now.
3. Google Cloud console: add the redirect URI `https://beta.miyoglobal.com/api/account/auth/callback/google` to
   the OAuth client whose ID is set. Optional X app: callback `.../api/account/auth/callback/twitter`, then add
   `X_CLIENT_ID` and `X_CLIENT_SECRET`.
4. Redeploy, then set `ACCOUNTS_ENABLED=true` and redeploy again. Create one internal test account, confirm the
   email code arrives, and check `/account`.
5. Provision desk staff with `scripts/staff.ts` (see `docs/PILOT_OPERATIONS.md`); each person enrols an
   authenticator on `/account` before the desk opens.
6. Business sign-off (below), then the finance lead enters seller details in Desk, Settings and confirms them.
7. Only then set `PILOT_OPERATIONS_ENABLED=true` and redeploy. Run one supervised order end to end.
8. Remove `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL`.

## 4. Business actions outside the app

- Approve the seller entity, address, GSTIN/TRN and bank details used on invoices.
- Approve tax treatment for India (GST) and the UAE (VAT) and who issues the tax invoice (the app does not).
- Approve the refund and remedy policy, and have the draft Terms, Privacy policy and Recruitment notice reviewed.
- Decide the pilot fee currency per customer and the finance mailbox that sends invoices.
- Name the desk staff and their roles (ops admin, recruiter, verifier, finance).
