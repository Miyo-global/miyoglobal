# AUTH_QUICK_LOGIN.md: Sign-in for the beta (short by design)

> Historical. Replaced on 16 Dec 2026 by `docs/SELECT_PRIVATE_BETA.md`: email-only sign-in and sign-up are gone.

Version 1.0 · 10 Dec 2026 · Decision by Manasa: no OTP, no passwords, no OAuth in this build.

## What we build

One page, `/login`, that signs you in as a seeded demo person in one click.

```mermaid
flowchart LR
  A["/login"] -->|click a card| B["POST /api/auth/quick-login"]
  A -->|type email| C["POST /api/auth/email"]
  C -->|seeded email| B2[Session set]
  C -->|unknown email| D[Offer: create candidate or company demo account]
  D --> B2
  B --> B2
  B2 --> E{onboarding complete?}
  E -->|no| F["/onboarding"]
  E -->|yes| G["Role home: /c/home, /r/home or /admin"]
```

## Login page layout

- Heading `Sign in to the MIYO beta`; helper `Demo build. Pick an account to sign in as that person. No password needed.`
- Three groups of cards: **Candidates**, **Companies**, **MIYO desk**. Each card: initial monogram, full name, one line of context, and a state tag, e.g.
  - `Ananya Rao` · `Senior React Developer, Hyderabad` · `Published pitch, 1 match request waiting`
  - `Kavya Reddy` · `Head of Talent, Northbridge Systems` · `Growth plan, Trusted`
  - `Divya Menon` · `MIYO desk, Hyderabad` · `Admin`
- Which cards appear is defined in `SEED_DATA.md` §2 (field `quickLogin: true`). The card is a `<button>` with `data-testid="quick-login-<seedKey>"`.
- Below the cards: `Or sign in with an email` → one email input and `Continue`. An unknown email shows `No demo account uses that email.` and two buttons: `Create a candidate account` and `Create a company account` (asks for full name only), then goes to `/onboarding`.
- Free-mail domains (`gmail.com`, `yahoo.com`, `outlook.com`, `hotmail.com`, `icloud.com`, `rediffmail.com`, `proton.me`) cannot create a company account: `Company accounts need a work email, like name@yourcompany.com.`

## Session

- Cookie `miyo_session`, httpOnly, `SameSite=Lax`, `Secure` outside localhost, 7-day expiry, JWT (HS256, `SESSION_SECRET`) with `{ sub: userId, role, iat }`.
- `src/middleware.ts` guards: `/c/*` needs `CANDIDATE`, `/r/*` needs `RECRUITER`, `/admin/*` needs `ADMIN`, `/onboarding` needs any session. Wrong role → redirect to that user's home. No session → `/login?next=<path>`.
- `POST /api/auth/logout` clears the cookie. The demo banner's `Switch account` link logs out and opens `/login`.
- If `DEMO_LOGIN_ENABLED` is not `true`, `/login` shows `Sign-in is closed on this build.` and both endpoints return 403.
- Suspended users (admin action) get `This account is paused by the MIYO desk. Write to beta@miyoglobal.com.` and no session.

## Endpoints

| Method | Path | Body | Result |
|---|---|---|---|
| POST | `/api/auth/quick-login` | `{ userId }` | Sets cookie; `{ data: { redirectTo } }` |
| POST | `/api/auth/email` | `{ email }` | Known: sets cookie, `{ redirectTo }`. Unknown: `404 { error: { code: "NO_DEMO_ACCOUNT" } }` |
| POST | `/api/auth/signup` | `{ email, fullName, role: "CANDIDATE" \| "RECRUITER" }` | Creates user, sets cookie, `{ redirectTo: "/onboarding" }` |
| POST | `/api/auth/logout` | none | Clears cookie |
| GET | `/api/auth/me` | none | `{ user, company?, onboardingComplete }` |

## Events

`auth_login` `{ method: "quick" | "email", role, seedKey? }`, `auth_signup` `{ role }`, `auth_logout`.

## QA

- Each quick-login card lands on the right page for its state (onboarding vs home).
- Visiting `/r/home` as a candidate redirects to `/c/home`.
- Unknown email flow creates an account and reaches onboarding.
- Company signup with a gmail address is refused with the exact message above.

Real authentication (phone OTP for candidates, work-email OTP for companies, passkeys for admins) is **out of scope** for this build and tracked in the knowledge base roadmap.
