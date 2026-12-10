# PRD 08: Plans, payments (mock checkout, INR and AED), the admin panel and analytics

Version 1.0 · 10 Dec 2026 · Depends on: SEED_DATA §1, §10; PRD_04, PRD_06, PRD_07; TECH_STACK §4 (payments adapter), §5 (demo clock)

## 1. Problem and goal

MIYO earns from companies, never from candidates. The model is "pay for matches, not for job posts": watching and swiping are free, a match request costs one unlock, the Free Trial gives 5 a month, and plans add more. Companies in India pay in INR with GST invoices; UAE companies pay in AED with VAT invoices. The MIYO desk needs one console to run the beta: review queues, companies, money, reports, and numbers that tell us if the product works.

**Goal:** a company can see its plan and unlocks, upgrade, downgrade, buy extra unlocks and pay a Select fee through a realistic mock checkout with correct tax and an invoice; the desk can run every operational queue and read the key metrics from `/admin`.

## 2. Users and roles

| Role | Can |
|---|---|
| Company OWNER / ADMIN | View billing, change plan, buy unlocks, pay, download invoices, manage seats |
| HIRING_MANAGER | View plan and unlocks only |
| Candidate | Nothing to pay. Sees `Always free` on the pricing page |
| MIYO admin | Everything in §3.3; all actions audit-logged |
| Public visitor | `/pricing` |

## 3. User stories and acceptance criteria

### 3.1 Plans and billing (company)

**PB-1 Pricing page.** `/pricing` (public and in-app) shows the four plans from SEED_DATA §1 with a currency toggle `INR | AED`, the extra-unlock price, the compare table, and the FAQ from the live beta (what counts as an unlock, plan changes, GST/VAT invoices, payment methods, letting a match expire). Prices read `₹12,500 / month + 18% GST`. Enterprise shows `Talk to us` (mailto `beta@miyoglobal.com`).

**PB-2 Billing overview.** `/r/billing` shows: current plan card (name, price, period `1–31 Dec 2026`, renews on), unlocks card (`4 of 5 plan unlocks left · 0 purchased · resets 1 Jan 2027, 05:30 IST`), usage bar, open roles `1 of 1`, seats `1 of 1`, buttons `Change plan`, `Buy unlocks`; payment history table (date, description, amount, tax, total, method, status, invoice link); billing details form (billing name, address, GSTIN or TRN).

**PB-3 Upgrade.** Choosing a higher plan shows the pro-rated charge for the rest of the month: `Growth from today: ₹8,870.97 + ₹1,596.77 GST = ₹10,467.74 for 10–31 Dec, then ₹14,750 a month.` (example for an upgrade from Free on 10 Dec, IGST) After payment: plan changes at once, the unlock difference for this month is granted (`+45 unlocks added for December`), open role and seat limits rise.

**PB-4 Downgrade.** Choosing a lower plan schedules it for the next period: `You'll move to Free Trial on 1 Jan 2027. You keep Growth until then.` If open roles exceed the new limit at that time, the newest extra roles are paused with a notification listing them. Cancel scheduled downgrade is possible.

**PB-5 Buy unlocks.** Quantity picker (1, 5, 10, 25), price per unlock ₹350 / AED 15, tax line, total. Purchased unlocks are added after payment and don't expire (TBD (to confirm)).

**PB-6 Mock checkout.** `/r/billing/checkout/[sessionId]` looks like a hosted payment page inside the app: MIYO wordmark, order summary (lines, tax, total in mono), method tabs:
- Card: number, expiry, CVC, name. `4242 4242 4242 4242` succeeds; `4000 0000 0000 0002` declines (`The bank declined the card ending 0002. No money was taken. Try another card or UPI.`); any other valid Luhn number succeeds; invalid Luhn shows a field error.
- UPI (INR only): VPA field. `success@miyo` succeeds after a 2 s "Waiting for approval in your UPI app" state; `failure@miyo` fails.
- Bank transfer: shows fictional MIYO bank details and a reference (`MIYO-PAY-7F3K2`); creates a `PENDING` payment; the product (plan/unlocks/Select) activates only when an admin marks it paid.
- A clear strip at the top: `Test checkout. No real payment is taken.`
- Session expires after 30 minutes: `This checkout expired. Go back to Billing to start again.`

**PB-7 Invoices.** Every successful payment creates an invoice at `/r/billing/invoices/[number]`: a print-styled HTML page (A4, Source Serif headings, Plex Sans body, mono numbers) with seller (Miyo Global Private Limited, Hyderabad, GSTIN `TBD (to confirm)` for INR; Prime Assets Education & Training Ltd., Ras Al Khaimah, TRN `TBD (to confirm)` for AED), buyer billing details, line items, tax breakdown, total, payment method, and `Print or save as PDF` button.

**PB-8 Seats.** `/r/team`: members list with role and seat toggle; invite by email (creates a user with `RECRUITER` role tied to the company on first login via email sign-in; domain must match); seat count limited by plan.

### 3.2 Recruiter analytics (Growth and up)

**PB-9** `/r/analytics`: per role and overall, last 30 days: funnel (cards viewed → shortlisted → requested → accepted → interview → hired), acceptance rate, median candidate response time, median first-reply time, reliability trend (weekly), unlocks used per week. FREE plan sees a locked preview with `Analytics are on Growth and Team.`

### 3.3 Admin panel

**AD-1 Admin home `/admin`.** KPI tiles (mono numbers, with 7-day change): published candidates, verified companies, open roles, match requests (7 d), acceptance rate (7 d), median candidate response (h), hires (30 d), revenue month-to-date (separate tiles for INR and AED, never summed). Queue tiles with counts and oldest age: pitches to review, verifications, flagged assessments, Select due in 48 h, open reports, pending bank transfers. Each tile links to its queue.

**AD-2 Queues.** `/admin/pitches` (PRD_02 §7.4: video player, transcript, auto checks, Approve / Request changes / Reject with note), `/admin/verification` (PRD_04), `/admin/assessments` (PRD_03 §7.5), `/admin/select` (PRD_07), `/admin/reports` (report detail with the reported content in context, actions: Dismiss, Hide message, Warn company, Suspend user, Revoke company verification), `/admin/certificates` (verify or reject candidate certificates → skill `verifiedBy = CERT` or `DESK`).

**AD-3 Users `/admin/users`.** Table of all users (search, role filter), detail with profile summary, activity, matches; actions `Suspend` / `Reactivate` (reason required), `Sign in as this user` is **not** provided (privacy), `Reset onboarding` (demo only).

**AD-4 Companies `/admin/companies`.** Table (name, country, tier, plan, open roles, unlocks left, reliability, created). Detail: verification history, members, roles, matches count, payments, ledger with `Adjust unlocks` (delta ±, bucket, note required), `Change plan` (comp, no charge, note required), `Revoke verification`.

**AD-5 Payments `/admin/payments`.** All payments with filters (status, currency, purpose); `Mark as paid` for PENDING bank transfers (activates the purchase, issues the invoice); `Refund` for SUCCEEDED (mock refund, status REFUNDED, reverses unlocks or plan grant where relevant, issues a credit note line on the invoice page).

**AD-6 Plans `/admin/plans`.** Read-only table of plans plus edit for AED prices and the extra-unlock price (INR plan prices are fixed by the live pricing page; editing them is out of scope). Changes apply to new checkouts only.

**AD-7 Analytics `/admin/analytics`.** Charts (Recharts, DESIGN_SYSTEM chart palette), date range 7/30/90 days:
1. Match requests vs accepted per day (line).
2. Marketplace funnel (horizontal bars): deck cards viewed → requests → accepted → interviews → hires.
3. Pitch pipeline: submitted, approved first time, changes requested, rejected (stacked bars per week).
4. Verification: auto-passed vs manual, median hours in queue.
5. Revenue by month, one chart per currency.
6. Unlock usage by plan (bar): average used vs allowance.
7. Reliability distribution of companies (histogram buckets 0–49, 50–69, 70–89, 90–100).
A note under the charts: `Includes generated sample history` when synthetic events exist. Export CSV for each chart.

**AD-8 Webhooks `/admin/webhooks`.** Outbound ATS webhook log: match, ref, status, timestamp (IST), signature (truncated), `View payload` (JSON viewer).

**AD-9 Audit log `/admin/audit`.** Append-only list: when (IST), who, action, target, before/after diff. Filter by actor, action, target.

**AD-10 Settings `/admin/settings`.** Demo clock (current offset, buttons +1 h, +12 h, +49 h, +8 days, +31 days, Reset; shows `Demo time: 12 Dec 2026, 15:20 IST`), Select fees, INR per AED rate, `Reset demo data` (runs the seed again, confirm with typed `RESET`; only when `DEMO_TOOLS_ENABLED=true`).

## 4. Screens (states summary)

| Screen | Empty | Loading | Error |
|---|---|---|---|
| `/r/billing` | Payment history: `No payments yet. You're on the Free Trial: 5 unlocks a month, no card needed.` | Skeleton cards and 3 rows | Banner + retry |
| Checkout | n/a | Button spinner; UPI waiting state with 2 s timer | Field errors; declined panel; expired page |
| Invoice | n/a | Skeleton | `Invoice not found.` (404) |
| `/r/analytics` | `No activity in the last 30 days.` | Skeleton charts | Banner |
| `/admin` | Queue tiles show `0 · clear` in success text | Skeleton tiles | Per-tile error with retry (one failing tile doesn't break the page) |
| Admin tables | One sentence + action (DESIGN_SYSTEM §7.10) | 6 skeleton rows | Inline banner |
| `/admin/analytics` | `No events in this range.` | Skeleton charts | Banner |

Admin layout: left sidebar grouped `Overview` (Home, Analytics), `Queues` (Pitches, Verification, Assessments, Select, Reports, Certificates), `Records` (Users, Companies, Roles, Payments, Webhooks), `System` (Plans, Audit log, Settings). Queue items show count badges (navy pill, white mono).

## 5. Flow

```mermaid
flowchart TD
  A[Company on Billing or paywall] --> B{What}
  B -->|Upgrade| C[Pro-rated quote]
  B -->|Buy unlocks| D[Quantity + tax]
  B -->|Select fee| E[From PRD_07]
  C & D & E --> F[CheckoutSession OPEN, 30 min]
  F --> G{Method}
  G -->|Card 4242 / UPI success| H[Payment SUCCEEDED]
  G -->|Card 0002 / UPI failure| I[FAILED, retry]
  G -->|Bank transfer| J[PENDING] -->|Admin marks paid| H
  H --> K[Apply: plan change + unlock grant / purchased unlocks / Select SUBMITTED]
  K --> L[Invoice issued, notification, event]
  H -->|Admin refund| M[REFUNDED, reverse grant]
```

## 6. Business rules

- Billing period = calendar month (beta simplification). Plan unlock grant is created lazily on first read in a month (PRD_06 §7.3).
- Upgrade: immediate, pro-rated by days remaining (including today) over days in month; unlock difference granted for the current month.
- Downgrade: at next period start; no refunds for the current month.
- Tax:
  - INR: 18% GST. If the buyer GSTIN state code is `36` (Telangana, same as MIYO), show CGST 9% + SGST 9%; otherwise IGST 18%. No GSTIN: treat as IGST 18% (TBD (to confirm)).
  - AED: VAT 5%.
  - Compute in minor units: `tax = round_half_up(amount × rateBp / 10000)`.
- Money display per DESIGN_SYSTEM §8.1 (Indian grouping for INR, `AED 1,941.45`).
- Currency is fixed per company (`billingCurrency`) and cannot be changed by the company once a payment succeeds (admin can).
- Candidates are never shown a paywall or price anywhere except `Always free` copy.
- All admin actions write `AuditLog` with before/after.

## 7. Core logic

```text
function quoteUpgrade(company, newPlan):
  cur = plan(company); require newPlan.price > cur.price
  days = daysInMonth(now()); left = days - dayOfMonth(now()) + 1
  diff = price(newPlan, currency) - price(cur, currency)
  amount = round(diff * left / days)                  # minor units
  tax = taxFor(company, amount)
  return {amount, tax, total: amount + tax, periodLabel, unlockGrant: newPlan.unlocks - cur.unlocks}

function taxFor(company, amount):
  if company.billingCurrency == INR:
     rate = 1800
     split = company.taxId startsWith "36" ? [CGST 900, SGST 900] : [IGST 1800]
  else: rate = 500; split = [VAT 500]
  return {total: roundHalfUp(amount * rate / 10000), split}

function createCheckout(company, purpose, payload):
  quote = purpose == SUBSCRIPTION ? quoteUpgrade(...) : purpose == EXTRA_UNLOCKS ? unitPrice*qty : selectFee
  return CheckoutSession.create({companyId, purpose, payload, amountMinor, taxMinor, totalMinor,
                                 currency: company.billingCurrency, status: OPEN, expiresAt: now()+30m})

function confirmCheckout(session, method, details):
  require session.status == OPEN and session.expiresAt > now()
  result = payments.confirm(session, method, details)     # mock rules in PB-6
  p = Payment.create({..., method, status: result.status, failureReason: result.reason})
  if p.status == SUCCEEDED: fulfil(session, p)
  track("payment_attempted", {purpose, method, currency, status})
  return p

function fulfil(session, p):            # idempotent on payment id
  transaction:
    switch session.purpose:
      SUBSCRIPTION: sub.planId = newPlan; UnlockLedger +grant (PLAN_CHANGE_GRANT, current period)
      EXTRA_UNLOCKS: UnlockLedger +qty (PURCHASED, PURCHASE, paymentId)
      SELECT_FEE: onPaymentSucceeded(SELECT_FEE, request)       # PRD_07 §7.5
    session.status = COMPLETED; p.paidAt = now()
    Invoice.create({number: nextInvoiceNumber(currency), taxType, taxRateBp, billedTo, lines})
  notify owner PAYMENT_SUCCEEDED

function applyScheduledDowngrades():     # lazy, on billing reads at period start
  for sub where pendingPlanId and currentPeriodEnd < now():
     sub.planId = pendingPlanId; pendingPlanId = null; roll period
     excess = openRoles(company) - newPlan.openRoles
     if excess > 0: pause newest `excess` OPEN roles; notify owner with list

function refund(admin, payment, note):
  require payment.status == SUCCEEDED
  payments.refund(payment); payment.status = REFUNDED
  if purpose == EXTRA_UNLOCKS: UnlockLedger -min(qty, purchasedBalance) (ADMIN_ADJUST, note)
  if purpose == SELECT_FEE: selectRequest.status = CLOSED; outcome = CANCELLED
  if purpose == SUBSCRIPTION: revert plan at admin's choice (default: keep until period end)
  audit("payment.refund", payment, note)

function nextInvoiceNumber(currency):
  key = currency == INR ? "invoice_seq_in" : "invoice_seq_ae"
  n = atomic increment Setting(key)
  return (currency == INR ? "MIYO-IN-" : "MIYO-AE-") + year(now()) + "-" + pad(n, 5)
```

KPI definitions (admin home and analytics; compute from tables, not only events, where possible):

```text
acceptanceRate(7d) = count(Match accepted in 7d) / count(Match requested in 7d where respondBy passed or responded)
medianResponseHours = median(acceptedAt|declinedAt - requestedAt) for matches responded in 7d
hires30d = count(Match status HIRED, updated in 30d)
revenueMTD[currency] = sum(Payment.totalMinor where SUCCEEDED and paidAt in month and currency) - refunds
funnel = counts of events deck_card_viewed, match_requested, match_responded(accept), interview_confirmed, hire_recorded
```

## 8. Data

`Plan`, `Subscription`, `UnlockLedger`, `CheckoutSession`, `Payment`, `Invoice`, `Setting`, `CompanyMember` (seats), `Event`, `AuditLog`, `Report`, `OutboundWebhook`.

## 9. API

| Method | Path | Notes |
|---|---|---|
| GET | `/api/plans` | Public; `?currency=INR\|AED` |
| GET | `/api/billing` | Plan, period, unlocks, limits, payments |
| POST | `/api/billing/quote` | `{ purpose, planCode?, quantity? }` → amounts and tax lines |
| POST | `/api/billing/checkout` | Creates session → `{ url }`; 403 `NOT_BILLING_ADMIN`; 409 `SAME_PLAN`; 422 `ENTERPRISE_CONTACT_ONLY` |
| GET | `/api/billing/checkout/:id` | Session summary; 410 `CHECKOUT_EXPIRED` |
| POST | `/api/billing/checkout/:id/confirm` | `{ method, card? \| vpa? }` → payment; 402 `PAYMENT_DECLINED` |
| POST | `/api/billing/downgrade` | `{ planCode }` schedules; `DELETE` cancels |
| GET | `/api/billing/invoices/:number` | Own company only |
| PATCH | `/api/billing/details` | Billing name, address, tax id (GSTIN format check for INR; TRN 15 digits for AED) |
| GET/POST/PATCH | `/api/team[/:memberId]` | Members, invites, seat toggles; 409 `SEAT_LIMIT` |
| GET | `/api/analytics/company?roleId=&range=` | Growth+; 403 `PLAN_FEATURE` |
| GET | `/api/admin/overview` | KPI and queue tiles |
| GET | `/api/admin/analytics?range=` | Chart series |
| GET | `/api/admin/analytics/:chart.csv` | CSV export |
| GET/POST | `/api/admin/users[/:id/suspend\|reactivate\|reset-onboarding]` | |
| GET | `/api/admin/companies[/:id]` | |
| POST | `/api/admin/companies/:id/plan` | `{ planCode, note }` |
| POST | `/api/admin/companies/:id/ledger` | `{ delta, bucket, note }` |
| GET | `/api/admin/payments` | |
| POST | `/api/admin/payments/:id/mark-paid` | Bank transfer |
| POST | `/api/admin/payments/:id/refund` | `{ note }` |
| GET/PATCH | `/api/admin/plans` | AED prices, extra unlock price |
| GET | `/api/admin/reports`, POST `/api/admin/reports/:id/action` | `{ action, note }` |
| GET/POST | `/api/admin/certificates[/:id/decide]` | |
| GET | `/api/admin/audit?actor=&action=&target=` | |
| GET/PATCH | `/api/admin/settings` | Fees, rate |
| POST | `/api/dev/clock` | `{ addHours \| reset }`; only with `DEMO_TOOLS_ENABLED=true` |
| POST | `/api/dev/reset` | Re-seed; same guard |

## 10. Edge cases

- Upgrade on the last day of the month: pro-rate for 1 day; next month bills the full new price.
- Payment succeeds but fulfilment throws: payment is kept as SUCCEEDED, fulfilment retried on next billing read (idempotent), admin sees a `Needs attention` flag.
- Two checkouts open for different plans: completing one expires the other.
- AED company tries UPI: method hidden; API returns 422 `METHOD_NOT_AVAILABLE`.
- Refund of purchased unlocks already spent: reverse only the unspent balance, note the rest.
- Demo clock moved back (Reset) after monthly grants for a future month: grants are keyed by `periodKey`; the balance reads the current period only, so no double counting.
- Admin suspends a recruiter who is the only OWNER: blocked with `Assign another owner first.`
- Analytics with mixed currencies: never summed; always per currency.

## 11. Analytics events

`pricing_viewed {currency}`, `plan_change_started {from, to}`, `checkout_created {purpose, currency, total}`, `payment_attempted {method, status}`, `payment_succeeded {purpose, currency, total}`, `payment_failed {reason}`, `plan_upgraded {from, to}`, `plan_downgrade_scheduled {from, to}`, `unlocks_purchased {qty}`, `invoice_viewed`, `team_member_invited`, `seat_assigned`, `company_analytics_viewed`, `admin_action {action, targetType}` (in addition to AuditLog), `demo_clock_changed {addHours}`.

## 12. Success metrics

- Free Trial companies that exhaust 5 unlocks: ≥ 10% pay (unlocks or plan) within 14 days.
- Checkout success rate (excluding test declines) ≥ 95%.
- Admin: all queues cleared within SLA (pitches 1 working day, verification 1 working day, Select 7 days) ≥ 90% of the time.
- Zero tax calculation defects in QA (unit-tested amounts in §14).

## 13. Out of scope

Real payment gateways, real GST e-invoicing (IRN) or UAE e-invoicing, dunning and card retries, annual plans, coupons, multi-currency per company, USD pricing (shown on the live page toggle but not built here; TBD (to confirm)), SSO for Enterprise, data warehouse exports.

## 14. QA checklist

- [ ] `/pricing` toggles INR/AED and shows the exact prices from SEED_DATA §1.
- [ ] Unit tests (pass the date in explicitly): Growth upgrade from Free on 10 Dec 2026 = ₹12,500 × 22/31 = ₹8,870.97 → `887097` paise; IGST 18% for a Karnataka (`29`) GSTIN = `159677` paise; CGST 9% + SGST 9% split for a Telangana (`36`) GSTIN; AED 1,849 × 5% = AED 92.45; invoice numbers increment separately per currency.
- [ ] Sneha upgrades to Growth with card 4242: plan changes, `+45` grant row, open-role limit 3, invoice page renders and prints.
- [ ] Card 0002 shows the declined message and creates a FAILED payment; nothing changes.
- [ ] UPI `success@miyo` waits ~2 s then succeeds; `failure@miyo` fails.
- [ ] Bank transfer for 5 unlocks as Omar → PENDING; Yusuf marks paid → unlocks +5, invoice `MIYO-AE-…`.
- [ ] Kavya schedules a downgrade to Free; demo clock +31 days → plan is Free, two newest open roles paused, notification lists them.
- [ ] Admin home tiles match the database (spot-check counts via API).
- [ ] Admin analytics renders all 7 charts with the synthetic note; CSV export downloads.
- [ ] Admin ledger adjust requires a note and writes AuditLog.
- [ ] Demo clock buttons change `Demo time` and expire timers as expected.
- [ ] Suspended user cannot sign in and sees the exact message.
- [ ] Screenshots: pricing (both currencies), billing (Free and Growth), checkout (card, UPI waiting, declined, bank transfer), invoice (INR and AED), team, recruiter analytics (locked and unlocked), every admin page.

## 15. Open questions

- AED plan prices (AED 549 / AED 1,849) and AED extra unlock (AED 15): TBD (to confirm).
- MIYO seller GSTIN and UAE TRN for invoices: TBD (to confirm); placeholders shown.
- GST treatment without a buyer GSTIN: TBD (to confirm).
- Do purchased unlocks expire? TBD (to confirm).
- USD pricing for other countries: TBD (to confirm).
