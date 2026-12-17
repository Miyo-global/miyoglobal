# Pilot operations: MIYO Select for the first paying employers

How the controlled paid pilot runs on `beta.miyoglobal.com`. The sample workspace (15 fictional people, demo clock, test checkout) keeps running beside it, unchanged.

## Two workspaces

| | Sample workspace | Verified workspace |
| --- | --- | --- |
| Who | The fixture people (`seedKey` set) | People who confirmed their email through verified sign-in |
| Sign-in | Sample accounts on `/login`, when `DEMO_LOGIN_ENABLED=true` | `/login` with email and password, Google or X, when `ACCOUNTS_ENABLED=true` |
| Clock | Demo clock (movable) | Real time, always |
| Money | Test checkout, nothing real | Invoices and bank transfers recorded by the desk, nothing charged by the app |
| Email | Never | Transactional email through the configured provider |

Every database query goes through a fence chosen per request (`src/server/db.ts`, `src/server/workspace.ts`). A real person never sees a sample row and a sample admin never sees a real one. Legacy accounts typed in before verified sign-in (no `seedKey`, workspace `DEMO`) sit in neither, and are never turned into verified people.

## Switches (Vercel project `miyoglobal-beta`, names only)

| Name | Pilot value | Effect |
| --- | --- | --- |
| `BETA_ACCESS_CODE` | keep set | The private access gate stays on |
| `ACCOUNTS_ENABLED` | `true` when mail and secrets are set | Opens verified sign-in |
| `ACCOUNT_AUTH_SECRET`, `ACCOUNT_BASE_URL` | set | `ACCOUNT_BASE_URL=https://beta.miyoglobal.com` |
| `MAIL_TRANSPORT`, `ZEPTOMAIL_API_URL`, `ZEPTOMAIL_API_TOKEN`, `EMAIL_FROM_ADDRESS`, `EMAIL_FROM_NAME` | `zeptomail` and its values | Codes and transactional email. `sink` is refused on a host |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | optional | Callback `https://beta.miyoglobal.com/api/account/auth/callback/google` |
| `X_CLIENT_ID`, `X_CLIENT_SECRET` | optional | Callback `https://beta.miyoglobal.com/api/account/auth/callback/twitter` |
| `PILOT_OPERATIONS_ENABLED` | `true` when seller details are confirmed | Lets the verified desk record invoices, receipts and refunds |
| `CRON_SECRET` | 32+ random characters | Protects the daily job `/api/cron/tick` (sends waiting email, Select reminders and expiry) |

With any of these unset, the matching feature stays closed and says so; nothing falls back to a sample provider for a real person.

## Desk staff

There is no page to become staff. Provision each person from a machine with the beta database URL:

```sh
# Postgres client first, then:
BETA_DATABASE_URL=... node --import tsx scripts/staff.ts add <email> "<Full name>" <OPS_ADMIN|RECRUITER|VERIFIER|FINANCE>
BETA_DATABASE_URL=... node --import tsx scripts/staff.ts list
BETA_DATABASE_URL=... node --import tsx scripts/staff.ts role <email> <role>
BETA_DATABASE_URL=... node --import tsx scripts/staff.ts suspend <email>   # also ends their sessions
```

The person then creates an account with that exact address, confirms it, turns on authenticator codes on `/account`, and signs in again with the code. The desk opens only for a session that passed the code in that session. Google and X sign-in never open the desk. Roles:

| Role | Reads | Changes |
| --- | --- | --- |
| Ops admin | everything | everything |
| Recruiter | Select, pitches, reports, verification | Select orders and shortlists |
| Verification reviewer | verification, companies, pitches | verification decisions |
| Finance | Select, payments, verification | invoices, receipts, refunds |

## A Select order, end to end

1. A verified company owner submits the company. The desk opens the case (Start review), checks the documents, and approves with an evidence reference, asks for more information, rejects or suspends. Nothing is checked automatically for a verified company.
2. Colleagues join by owner invitation, or ask to join and wait for the owner or desk to approve. A matching email domain never grants membership.
3. The company writes the brief and approves the scope and fee. The desk is notified.
4. Finance issues the invoice from Payments (only once seller details are confirmed in Settings). Send the PDF from the finance mailbox; the app does not generate tax invoices.
5. When the transfer arrives, Finance records the bank reference, payer, date and exact amount. The seven days start then. Duplicates and mismatched amounts are refused.
6. The recruiter builds the shortlist, asks each candidate's permission, and publishes. Candidate media is checked against the current permission on every request.
7. Refunds: send the money from the bank, then record the refund with its reference. A receipt recorded by mistake is reversed, which moves no money.

Record desk minutes and outside costs on each order; the pilot analytics use them for contribution per assignment.

## Privacy requests

Closing an account records an erasure request (shown under Privacy requests and on the overview). Erase now overwrites personal details, deletes stored files and removes the sign-in; invoices, receipts and audit entries stay against an anonymous record. A copy of their data is self-serve: Settings, Download my data. Requests that arrive by email are answered by hand.

## Seller details

Settings, verified desk only: legal name, address, GSTIN or TRN, and bank details, plus a confirmation box. Invoices are refused until confirmed. The values in the app are whatever the business types in; nothing ships pre-filled.

## Rollback

- Turn a feature off: unset its switch and redeploy. Data stays.
- Code: promote the previous Ready deployment of `miyoglobal-beta`, or push a revert commit to `beta`. The schema change of 17 Dec 2026 only adds tables, columns and indexes (see `prisma/postgres-prepush.sql`), so the previous build still runs on the upgraded database.

## Known limits

- The app records payments; it does not collect them. There is no gateway and no generated tax invoice.
- Assessments and the AI interview are closed for verified candidates; their transcripts are written by the candidate.
- `Company.domain` and `slug` are unique across both workspaces, so a real company whose domain equals a fictional sample's would be refused. The sample domains are invented, so this is unlikely.
- Email retries happen on the daily job or from the Emails page, not continuously.
