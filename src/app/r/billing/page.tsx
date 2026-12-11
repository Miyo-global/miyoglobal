import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { billingOverview, priceOf, unitUnlockPrice } from '@/server/services/billing'
import { PageHeader, Card, Meter } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { formatDate, formatDateTime, zoneFor } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { taxFor } from '@/lib/billing-math'
import type { Currency } from '@/lib/types'
import { BillingActions, BillingDetails } from './BillingClient'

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
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Billing & unlocks" kicker={ctx.company.displayName} />
      <div className="grid gap-lg md:grid-cols-3">
        <Card>
          <p className="text-label-sm text-text-secondary">Current plan</p>
          <p className="mt-xs text-title-lg text-primary">{o.plan.name}</p>
          <p className="font-mono text-body-md text-on-surface">
            {price
              ? `${formatMoney(price, cur)} / month + ${cur === 'INR' ? '18% GST' : '5% VAT'}`
              : o.plan.code === 'ENTERPRISE'
                ? 'Custom'
                : 'Free'}
          </p>
          <p className="mt-1 text-body-sm text-on-surface">
            Period {formatDate(o.sub.currentPeriodStart, zone).replace(/ \d{4}$/, '')}–
            {formatDate(o.sub.currentPeriodEnd, zone)} · renews{' '}
            {formatDate(new Date(o.sub.currentPeriodEnd.getTime() + 1000), zone)}
          </p>
          {o.pending && (
            <p className="mt-2 text-body-sm text-warning">
              You&apos;ll move to {o.pending.name} on{' '}
              {formatDate(new Date(o.sub.currentPeriodEnd.getTime() + 1000), zone)}. You keep {o.plan.name}{' '}
              until then.
            </p>
          )}
          <dl className="mt-3 grid grid-cols-2 gap-2 text-body-sm">
            <div>
              <dt className="text-text-secondary">Open roles</dt>
              <dd className="font-mono text-on-surface">
                {o.open} of {o.plan.openRoles === -1 ? 'unlimited' : o.plan.openRoles}
              </dd>
            </div>
            <div>
              <dt className="text-text-secondary">Seats</dt>
              <dd className="font-mono text-on-surface">
                {o.seats} of {seatsLimit === -1 ? 'unlimited' : seatsLimit}
              </dd>
            </div>
          </dl>
        </Card>
        <Card>
          <p className="text-label-sm text-text-secondary">Unlock balance</p>
          <p
            className="mt-xs font-mono text-headline-md tabular-nums text-primary"
            data-testid="unlocks-remaining"
          >
            {o.unlocks.total}
          </p>
          <p className="text-body-sm text-on-surface">
            {o.unlocks.planLeft} of {o.unlocks.planAllowance === -1 ? 'custom' : o.unlocks.planAllowance} plan
            unlocks left · {o.unlocks.purchased} purchased · resets{' '}
            {formatDateTime(resets, zone).replace(',', ` ${resets.getUTCFullYear()},`)}
          </p>
          <div className="mt-3">
            <Meter value={usedPlan} max={Math.max(1, o.unlocks.planAllowance)} label="Plan unlocks used" />
          </div>
          <p className="mt-2 text-body-sm text-text-secondary">
            Extra unlocks: {formatMoney(unit, cur)} each + {taxWord}. Purchased unlocks don&apos;t expire.
          </p>
        </Card>
        <Card className="flex flex-col justify-between gap-md">
          <p className="text-label-sm text-text-secondary">Need more unlocks or a different plan?</p>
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
        </Card>
      </div>
      <section>
        <h2 className="mb-md text-title-md text-primary">Payment history</h2>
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
                <Td>{formatDate(p.createdAt, zone)}</Td>
                <Td>{PURPOSE[p.purpose] ?? p.purpose}</Td>
                <Td num>{formatMoney(p.amountMinor, cur)}</Td>
                <Td num>{formatMoney(p.taxMinor, cur)}</Td>
                <Td num>{formatMoney(p.totalMinor, cur)}</Td>
                <Td className="font-mono">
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
                      className="font-mono text-primary underline"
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
      </section>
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
