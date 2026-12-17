import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { billingOverview, priceOf, unitUnlockPrice } from '@/server/services/billing'
import { PageHeader, Card, Meter, Section } from '@/components/ui/Misc'
import { currentWorkspace } from '@/server/workspace'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { formatDate, formatDateTime, zoneFor } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { taxFor } from '@/lib/billing-math'
import type { Currency } from '@/lib/types'
import { BillingActions, BillingDetails, CancelDowngrade } from './BillingClient'

export const metadata = { title: 'Billing' }

const PURPOSE: Record<string, string> = {
  SUBSCRIPTION: 'Plan',
  EXTRA_UNLOCKS: 'Extra unlocks',
  SELECT_FEE: 'MIYO Select fee',
}

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ change?: string; buy?: string }>
}) {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const sp = await searchParams
  const o = await billingOverview(ctx)
  const cur = ctx.company.billingCurrency as Currency
  const zone = zoneFor(ctx.company.country)
  const plans = await db.plan.findMany({ orderBy: { unlocksPerMonth: 'asc' } })
  const unit = await unitUnlockPrice(cur)
  const taxWord = cur === 'INR' ? 'GST' : 'VAT'
  const price = priceOf(o.plan, cur)
  const usedPlan = Math.max(0, o.unlocks.planAllowance - o.unlocks.planLeft)
  const seatsLimit = o.plan.seats
  const resets = new Date(o.unlocks.resetsAt)
  const live = (await currentWorkspace()) === 'LIVE'
  const [pilotInvoices, receipts] = live
    ? await Promise.all([
        db.paymentRequest.findMany({
          where: { request: { companyId: ctx.company.id } },
          include: { request: { include: { role: true } } },
          orderBy: { issuedOn: 'desc' },
        }),
        db.externalPayment.findMany({
          where: { request: { companyId: ctx.company.id }, reversedAt: null },
          orderBy: { receivedOn: 'desc' },
        }),
      ])
    : [[], []]
  const renews = formatDate(new Date(o.sub.currentPeriodEnd.getTime() + 1000), zone)
  const usage: { label: string; value: string; meter?: [number, number, string]; help: React.ReactNode }[] = [
    {
      label: 'Monthly plan unlocks',
      value: `${usedPlan} of ${o.unlocks.planAllowance === -1 ? 'custom' : o.unlocks.planAllowance} used`,
      meter: [usedPlan, Math.max(1, o.unlocks.planAllowance), 'Plan unlocks used'],
      help: `${o.unlocks.planLeft} left · resets ${formatDateTime(resets, zone).replace(',', ` ${resets.getUTCFullYear()},`)}. Unused plan unlocks don't roll over.`,
    },
    {
      label: 'Purchased unlocks',
      value: `${o.unlocks.purchased} left`,
      help: `${formatMoney(unit, cur)} each + ${taxWord}. Purchased unlocks don't expire and are used after your plan unlocks.`,
    },
    {
      label: 'Open roles',
      value: `${o.open} of ${o.plan.openRoles === -1 ? 'unlimited' : o.plan.openRoles}`,
      meter: o.plan.openRoles !== -1 ? [o.open, o.plan.openRoles, 'Open roles used'] : undefined,
      help: (
        <>
          Paused, draft and closed roles don&apos;t count.{' '}
          <Link href="/r/roles" className="font-semibold text-primary underline-offset-2 hover:underline">
            Manage roles
          </Link>
        </>
      ),
    },
    {
      label: 'Recruiter seats',
      value: `${o.seats} of ${seatsLimit === -1 ? 'unlimited' : seatsLimit}`,
      meter: seatsLimit !== -1 ? [o.seats, seatsLimit, 'Seats used'] : undefined,
      help: (
        <>
          A seat lets a teammate publish roles and request matches.{' '}
          <Link href="/r/team" className="font-semibold text-primary underline-offset-2 hover:underline">
            Manage team
          </Link>
        </>
      ),
    },
  ]
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader
        title="Billing & unlocks"
        kicker={ctx.company.displayName}
        actions={
          live ? undefined : (
            <BillingActions
              canPay={ctx.canAdminBilling}
              currency={cur}
              current={o.plan.code}
              openChange={sp.change === '1'}
              openBuy={sp.buy === '1'}
              unit={unit}
              plans={plans.map((p) => ({
                code: p.code,
                name: p.name,
                price: priceOf(p, cur),
                unlocks: p.unlocksPerMonth,
                roles: p.openRoles,
                seats: p.seats,
              }))}
              taxPreview={[1, 5, 10, 25].map((q) => ({
                q,
                amount: unit * q,
                tax: taxFor(cur, ctx.company.taxId, unit * q).total,
              }))}
            />
          )
        }
      >
        {live
          ? 'Your plan, usage and the invoices the MIYO desk has sent you.'
          : 'Sample workspace. Plan changes and purchases go through a test checkout; no money moves.'}
      </PageHeader>

      {live && (
        <Card className="flex flex-col gap-md">
          <h2 className="font-heading text-h2 text-primary">How to pay during the pilot</h2>
          <ol className="flex flex-col gap-sm text-body-md text-on-surface">
            <li>1. Approve a Select brief. The desk reviews it and sends you an invoice.</li>
            <li>2. Pay the invoice by bank transfer from your own bank, quoting the invoice number.</li>
            <li>3. The desk records the transfer when it arrives. The seven days start then.</li>
          </ol>
          <p className="text-body-sm text-text-secondary">
            MIYO never asks for card or bank login details in the app. Questions about an invoice: write to
            beta@miyoglobal.com.
          </p>
        </Card>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
        <Card className="flex flex-col gap-lg">
          <div className="flex flex-wrap items-start justify-between gap-md">
            <div>
              <p className="text-label-sm text-text-secondary">Current plan</p>
              <p className="mt-xs font-heading text-h2 text-primary">{o.plan.name}</p>
              <p className="text-body-md text-on-surface">
                {price
                  ? `${formatMoney(price, cur)} / month + ${cur === 'INR' ? '18% GST' : '5% VAT'}`
                  : o.plan.code === 'ENTERPRISE'
                    ? 'Custom'
                    : 'Free'}
              </p>
            </div>
            <div className="text-body-sm sm:text-right">
              <p className="text-label-sm text-text-secondary">Period</p>
              <p className="tabular text-on-surface">
                {formatDate(o.sub.currentPeriodStart, { tz: 'UTC', label: 'UTC' }).replace(/ \d{4}$/, '')}–
                {formatDate(o.sub.currentPeriodEnd, { tz: 'UTC', label: 'UTC' })}
              </p>
              <p className="text-text-secondary">Renews {renews}</p>
            </div>
          </div>
          {o.pending && (
            <div className="flex flex-wrap items-center justify-between gap-md rounded-lg border border-warning-container bg-warning-container/40 p-md">
              <p className="text-body-sm text-on-surface">
                You&apos;ll move to {o.pending.name} on {renews}. You keep {o.plan.name} until then.
              </p>
              {ctx.canAdminBilling && <CancelDowngrade to={o.pending.name} keep={o.plan.name} />}
            </div>
          )}
          <section aria-labelledby="usage-h">
            <h2 id="usage-h" className="font-heading text-title-lg text-primary">
              Usage this period
            </h2>
            <ul className="mt-sm divide-y divide-outline">
              {usage.map((x) => (
                <li key={x.label} className="grid gap-x-xl gap-y-xs py-md sm:grid-cols-[minmax(0,1fr)_200px]">
                  <div>
                    <p className="text-label-md text-on-surface">{x.label}</p>
                    <p className="tabular text-title-md text-primary">{x.value}</p>
                    <p className="text-body-sm text-text-secondary">{x.help}</p>
                  </div>
                  {x.meter && (
                    <div className="self-center">
                      <Meter value={x.meter[0]} max={x.meter[1]} label={x.meter[2]} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </Card>
        <div className="rounded-xl bg-primary p-[26px] text-on-primary">
          <p className="text-label-md text-navy-100">Unlocks available now</p>
          <p className="tabular mt-sm text-stat text-on-primary" data-testid="unlocks-remaining">
            {o.unlocks.total}
          </p>
          <p className="mt-sm text-body-sm text-navy-100">
            <span>{o.unlocks.planLeft}</span> from your plan · <span>{o.unlocks.purchased}</span> purchased
          </p>
          <p className="mt-md text-body-sm text-navy-100">
            One match request uses one unlock. Passing and shortlisting are free. MIYO Select interviews are
            included in the role fee and never use unlocks.
          </p>
        </div>
      </div>

      {live && (
        <Section
          title="Select invoices"
          description="Issued by the MIYO desk. Pay each one by bank transfer."
        >
          <Table label="Select invoices">
            <thead>
              <tr>
                <Th>Invoice</Th>
                <Th>Role</Th>
                <Th num>Total</Th>
                <Th>Due</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {pilotInvoices.map((i) => {
                const paid = receipts.some((x) => x.invoiceNumber === i.number)
                return (
                  <Tr key={i.id}>
                    <Td>{i.number}</Td>
                    <Td>{i.request.role.title}</Td>
                    <Td num>{formatMoney(i.totalMinor, i.currency as Currency)}</Td>
                    <Td>{i.dueOn ? formatDate(i.dueOn, zone) : ''}</Td>
                    <Td>
                      <StatusChip tone={paid ? 'success' : i.status === 'CANCELLED' ? 'neutral' : 'warning'}>
                        {paid
                          ? 'Payment received'
                          : i.status === 'CANCELLED'
                            ? 'Cancelled'
                            : 'Waiting for transfer'}
                      </StatusChip>
                    </Td>
                  </Tr>
                )
              })}
              {!pilotInvoices.length && (
                <TableEmpty cols={5}>
                  No invoices yet. One arrives after you approve a Select brief.
                </TableEmpty>
              )}
            </tbody>
          </Table>
        </Section>
      )}

      <Section title={live ? 'Earlier payments' : 'Payment history'}>
        <Table label="Payment history">
          <thead>
            <tr>
              <Th>Date</Th>
              <Th>Description</Th>
              <Th num>Amount</Th>
              <Th num>Tax</Th>
              <Th num>Total</Th>
              <Th>Method</Th>
              <Th>Status</Th>
              <Th>Invoice</Th>
            </tr>
          </thead>
          <tbody>
            {o.payments.map((p) => (
              <Tr key={p.id}>
                <Td className="whitespace-nowrap">{formatDate(p.createdAt, zone)}</Td>
                <Td>{PURPOSE[p.purpose] ?? p.purpose}</Td>
                <Td num>{formatMoney(p.amountMinor, cur)}</Td>
                <Td num>{formatMoney(p.taxMinor, cur)}</Td>
                <Td num>{formatMoney(p.totalMinor, cur)}</Td>
                <Td>
                  {p.method === 'CARD'
                    ? `Card ·${p.methodLast4OrHandle}`
                    : p.method === 'UPI'
                      ? `UPI ${p.methodLast4OrHandle}`
                      : 'Bank transfer'}
                </Td>
                <Td>
                  <StatusChip
                    tone={
                      p.status === 'SUCCEEDED'
                        ? 'success'
                        : p.status === 'FAILED'
                          ? 'danger'
                          : p.status === 'PENDING'
                            ? 'warning'
                            : 'neutral'
                    }
                  >
                    {p.status.toLowerCase()}
                  </StatusChip>
                  {p.failureReason && (
                    <span className="block text-body-sm text-text-secondary">{p.failureReason}</span>
                  )}
                </Td>
                <Td>
                  {p.invoice ? (
                    <Link
                      href={`/r/billing/invoices/${p.invoice.number}`}
                      className="font-semibold text-primary underline-offset-2 hover:underline"
                    >
                      {p.invoice.number}
                    </Link>
                  ) : (
                    ''
                  )}
                </Td>
              </Tr>
            ))}
            {!o.payments.length && (
              <TableEmpty cols={8}>
                No payments yet. You&apos;re on the Free Trial: 5 unlocks a month, no card needed.
              </TableEmpty>
            )}
          </tbody>
        </Table>
      </Section>
      <BillingDetails
        canEdit={ctx.canAdminBilling}
        currency={cur}
        initial={{
          billingName: ctx.company.billingName || ctx.company.legalName,
          billingAddress: ctx.company.billingAddress,
          taxId: ctx.company.taxId ?? '',
        }}
      />
    </div>
  )
}
