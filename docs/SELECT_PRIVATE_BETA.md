# MIYO Select private beta

What this release does, where its limits are, and how to run it. It replaces the demo-only sign-in described
in `docs/prd/AUTH_QUICK_LOGIN.md`.

## Baseline this started from

`beta` at `743351d`, 16 Dec 2026. Desktop and mobile Playwright on that commit: 140 passed, 8 skipped, 0 failed.

| Flow | Before | Now |
| --- | --- | --- |
| Sign in | Typing a known email signed you in. Unknown emails created accounts in the same tables as the sample people. | 15 named sample people, or a verified account kept in its own tables. |
| Public offer | Product tour with invented figures | One offer, its price, its remedy, and a sample deck of 17 fictional people |
| Deck | 120 px swipe, undo for 10 seconds | Quarter-card swipe, undo per decision, review sheet before an unlock is spent |
| Select order | Created before any approval; two orders possible under a race | Draft, approved terms, one open order per role, clock from payment |
| Select delivery | One "confirmed interest" checkbox; full names shown | Two separate permissions with source and expiry, evidence per must-have, first name and initial |
| Instant match | Any earlier interest opened contact details | Only if the candidate agreed for that company and role |

## Who can see what

- **Sample workspace.** Every fixture person has a `seedKey`. The app's `db` client (`src/server/db.ts`) adds
  that condition to each read and write, the desk included. Accounts that testers typed in before this release
  have no `seedKey`: they are legacy, they cannot sign in, and no screen shows them. Nothing was deleted.
- **Verified accounts.** `AuthUser` and its tables share no relation with `User`. A verified person reaches
  `/account` only. Candidate and company workspaces for real people are not open in this build.
- **Select.** `entryBlock` in `src/server/services/select.ts` is the one rule for showing a person. Add,
  publish, read and decide all call it. Someone who withdraws, pauses or blocks the company becomes an empty
  slot on the next load, on closed orders too.

## Verified sign-in

Built on better-auth, the library `main` already uses. It stays closed unless every item below is set, and the
sign-in page says so.

| Name | Purpose |
| --- | --- |
| `ACCOUNTS_ENABLED` | `true` opens it |
| `ACCOUNT_AUTH_SECRET` | 32+ random characters, different from `SESSION_SECRET` |
| `ACCOUNT_BASE_URL` | Exact public origin |
| `MAIL_TRANSPORT`, `ZEPTOMAIL_API_URL`, `ZEPTOMAIL_API_TOKEN`, `EMAIL_FROM_ADDRESS`, `EMAIL_FROM_NAME` | `zeptomail` sends codes. `sink` writes them to a local file and is refused on a host |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional |
| `X_CLIENT_ID`, `X_CLIENT_SECRET` | Optional |

Callback URLs to register, one set per origin:

- `https://beta.miyoglobal.com/api/account/auth/callback/google`
- `https://beta.miyoglobal.com/api/account/auth/callback/twitter`
- `http://localhost:3000/api/account/auth/callback/google` and `.../twitter` for local work

Rules worth knowing:

- Passwords: scrypt, N=65536, r=8, p=2. At least 12 characters.
- Codes: 8 digits, 10 minutes, one use, 5 tries, stored hashed. Limits apply per address and per source.
- A reset ends every session. Connecting or disconnecting a provider needs a sign-in from the last 10 minutes.
- Accounts are never joined because an address matches. Provider tokens and pictures are not stored.
- Google: PKCE and state, and the ID token's signature, issuer, audience and age are checked. The library does
  not send a nonce for Google in this flow.
- X: the numeric account id is the key. Without an email from X, the person adds and confirms one.
- There is no staff sign-up. Staff accounts with a second factor have to exist before real operations start.

## Select, step by step

1. Anyone with a seat can save a draft. Nothing is ordered.
2. The owner or an admin reviews the brief, total, due date and remedy, and approves. A changed brief gets a new
   version; a changed price needs a new approval.
3. The test payment starts the seven days. A second payment for the same order is returned.
4. The desk claims it, adds people, records or requests both answers, and fills in evidence for each must-have.
5. Publishing needs 3 to 5 people who are complete and have agreed. It happens once.
6. The company chooses Interview or Pass. With an introduction permission the conversation opens; without one
   the candidate gets 48 hours to say yes. "Booked" appears only after a time is picked.
7. A withdrawal hides the person, ends the conversation, and lets the desk publish a replacement.
8. Closing an order and refunding it are separate choices. Orders close by themselves after 30 days only if no
   conversation is live.

Recording money received outside the app (`ExternalPayment`) is written and tested but shut: it needs
`PILOT_OPERATIONS_ENABLED=true` and sample sign-in switched off. It has no screen yet.

## Sample data

27 people, 18 portraits, 17 published pitches. `src/server/seed/fixtures.ts` adds what this release needs to a
database that already has testers' changes: it looks for its own keys, skips anything edited, prints an undo
list, and does nothing on a second run.

    node --import tsx scripts/fixture-update.ts           # shows what would change
    node --import tsx scripts/fixture-update.ts --apply

The build runs both. Seed, reset, the demo clock and test setup refuse any database that is not on this machine
(`src/server/disposable.ts`). `BETA_RESEED` no longer exists.

## Still done by hand

Finding and calling candidates, agreeing changes to a brief that is already paid, checking a company's registration and signatory, invoicing and reconciling real
money, refunds outside the app, and erasing records when someone asks. Closing an account hides records; it does
not erase them.
