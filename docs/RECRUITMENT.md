# Recruitment platform (staging)

Candidates, companies and MIYO Desk on staging.miyoglobal.com. Nothing here runs on production, beta or the CMS.

## Architecture

- `src/server/recruit/` holds every rule. Each function takes an `Actor` that was read from the database for this request, and checks permission itself. Pages and actions only call these functions.
- `src/server/recruit/web.ts` connects them to Next.js: session lookup, page guards, and turning expected failures into form messages.
- `src/app/(portal)/` has the pages: `/login`, `/candidate`, `/company`, `/miyodesk`. `src/components/portal/` is the shared UI.
- `/apply`, `/referrals` and `/api/jobs` read jobs from the same database rows through `src/server/job-board.ts`. There is no job cache, so publishing or closing shows on the next request.
- `/` is the approved standalone homepage, served from `public/home/` by a rewrite in `next.config.ts`. The CMS "Home" section does not change it.
- Studio and CMS sign-in (`src/server/auth.ts`) is untouched. Recruitment has its own Better Auth instance, tables (`rec_*`) and cookie (`miyo-recruit.*`), and no HTTP auth endpoint, so `/api/auth` stays blocked on the public host.

## Isolation

`src/server/recruit/env.ts` keeps recruitment closed (pages answer 404, actions refuse, scripts exit) unless all of these hold:

| Setting | Rule |
| --- | --- |
| `NEXT_PUBLIC_ENV` | exactly `staging` |
| `NEXT_PUBLIC_SITE_URL` | `https://staging.miyoglobal.com`, or a local address |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | the Neon endpoint listed in `env.ts`, or a local database |
| `BETTER_AUTH_SECRET` | at least 32 characters. Generate a new one; do not reuse production's |

The database is Neon project `miyoglobal-recruitment-staging` (`empty-bonus-65422021`), created empty. The older `staging` branch of `miyoglobal-site` is not used: it was copied from production and holds its users, sessions and CVs.

Other settings: `DATABASE_URL_UNPOOLED` (migrations), `STAGING_EMAIL_ALLOWLIST` (who staging may email; empty means nobody), `ZEPTOMAIL_API_URL`, `ZEPTOMAIL_API_TOKEN`, `ZEPTOMAIL_BOUNCE_ADDRESS`, `EMAIL_FROM_ADDRESS`, `EMAIL_FROM_NAME`, `STAGING_SUPERADMIN_EMAIL` (seed only). Leave `FORMS_LIVE` unset: it controls the contact and referral forms, which can reach production services.

Because staging uses a new database, Studio posts and CMS content from the old one do not appear there.

## Data

Migration `drizzle/0004_recruitment.sql` only adds: 24 `rec_*` tables, one sequence, one function and two triggers.

- Identity: `rec_users`, `rec_sessions`, `rec_accounts`, `rec_verifications`, `rec_two_factors`, `rec_rate_limits`
- Staff: `rec_staff`, `rec_staff_invitations`
- Candidates: `rec_candidates`, `rec_documents`, `rec_applications`, `rec_application_events`
- Companies: `rec_companies`, `rec_company_members`, `rec_verification_cases`, `rec_requirements`, `rec_shortlist_items`, `rec_shortlist_feedback`
- Jobs: `rec_jobs`, `rec_job_assignments`, `rec_job_revisions`, `rec_import_runs`
- Shared: `rec_notifications`, `rec_audit_events`

Files are stored as bytes in `rec_documents`, in the same transaction as the application. They have no public address; `/api/recruit/files/<id>` checks and records every download. Types are read from the file's bytes, and the limit is 3 MB.

## Sign-in

1. The person asks for a code. Codes have 6 digits, work once, last 10 minutes, allow 5 wrong tries and are stored hashed. From one network, an address gets one code per 45 seconds and 6 per hour; from everywhere together, 20 per hour.
2. A new address becomes a candidate or company account according to the tab. An existing account keeps its type whichever tab is used. The MIYO Desk tab emails only invited staff and answers the same for everyone.
3. Staff then enter an authenticator code or a recovery code. Until they do, the session reaches only that step. Staff sessions last 12 hours; others 7 days.

Suspending someone, changing their role or resetting their authenticator deletes their sessions. Lost phone and recovery codes: a Superadmin uses "Reset authenticator" in Team. For the Superadmin, run `pnpm db:seed:staging-superadmin --reset-mfa`.

## Permissions

The list in `src/server/recruit/authz.ts` decides. Anything not listed is refused, and refusals are recorded.

| | Superadmin | Admin | Manager | Company | Candidate |
| --- | --- | --- | --- | --- | --- |
| Create job drafts | yes | yes | yes, owns them | | |
| Edit jobs | all | all | assigned | | |
| Edit a published job | at once | at once | needs approval | | |
| Publish, close, archive, assign | yes | yes | | | |
| Applications and candidates | all | all | assigned jobs | consented shortlist | own |
| Export applications | yes | yes | | | |
| Verify companies | yes | yes | | | |
| Company requirements | all | all | read assigned | own | |
| Share a candidate with a company | yes | yes | | | |
| Audit logs | yes | yes | | | |
| Staff, roles, sessions, settings | yes | | | | |

A company owner approves join requests; a matching email domain only allows asking. A company sees a candidate only while the candidate's consent and the share are both active, and never sees email, phone or recruiter notes.

## Jobs

`DRAFT`, `PENDING_APPROVAL`, `PUBLISHED`, `CLOSED`, `ARCHIVED`. Every save names the version it started from, so a second editor is told instead of overwriting. A Manager's edit to a published job is a pending revision; approving it is refused if the job changed in the meantime. Deadlines include the whole day in India. Published jobs past their deadline are hidden and take no applications.

### Import

```
pnpm db:import-jobs                     # dry run from https://www.miyoglobal.com/api/jobs
pnpm db:import-jobs jobs.json --apply   # import a file
pnpm db:import-jobs --apply
```

It reads the public endpoint only, never the Google Sheet. It keeps job IDs and addresses, skips IDs that already exist, reports duplicates and invalid rows, and imports in one transaction.

## Audit

`rec_audit_events` records actor, role at the time, action, resource, UTC time, request ID, changed fields, old and new values, result and request details. Changes and their events share a transaction: if the event cannot be written, the change does not happen. Triggers reject update, delete and truncate for every application user. Someone with owner access to the database itself could remove the triggers, so keep that access narrow.

Codes, tokens, authenticator secrets and file contents are never recorded. For candidate profiles only the names of the changed fields are kept.

## First setup

With the staging settings in the environment:

```
pnpm db:migrate
pnpm db:import-jobs
pnpm db:import-jobs --apply
pnpm db:seed:staging-superadmin
```

The seed invites the address in `STAGING_SUPERADMIN_EMAIL`, once. It creates no password, promotes no existing account, and does nothing if a Superadmin exists. `--resend` replaces an unused invitation. The address must also be in `STAGING_EMAIL_ALLOWLIST`.

## Tests

- `pnpm test` runs unit tests, and the integration tests when `RECRUIT_TEST_DATABASE_URL` is set. That database is dropped and rebuilt, so only a local one named `recruit_test` is accepted.
- `pnpm e2e` needs a build with `NEXT_PUBLIC_ENV=staging`. `pnpm e2e:studio` needs one with `NEXT_PUBLIC_ENV=production`; it also shows that recruitment is closed there. Both rebuild `DATABASE_URL`, which must be local and end in `_e2e`.

## Deployment

Staging only. Before the first deployment confirm which Vercel project owns staging.miyoglobal.com, that it builds the `staging` branch, and that its settings match the table above. `vercel.json` skips a build whose branch differs from `NEXT_PUBLIC_ENV`.

## Rollback

1. Point staging.miyoglobal.com back at the previous deployment. The recruitment tables do not affect older code.
2. Before a migration, create a Neon snapshot or branch of the recruitment project; restore it if the migration fails.
3. To remove the platform completely, delete the Neon project. No other environment uses it. This also deletes the audit history.
