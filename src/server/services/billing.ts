import { currentWorkspace } from '../workspace'
import { db, json, type Tx } from '../db'
import { now, addMinutes } from '../clock'
import { track } from '../events'
import { audit } from '../audit'
import { getSetting, nextSeq } from '../settings'
import { payments, type ConfirmInput } from '../adapters/payments'
import { notifier, notifyMany } from '../adapters/notifications'
import { adminUserIds, memberUserIds, ownerOf, type RecruiterCtx } from './company'
import { planFor, unlockBalance } from './ledger'
import { fail } from '@/lib/errors'
import { invoiceNumber, proRate, taxFor } from '@/lib/billing-math'
import { formatDate, monthKey } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { SELECT_DAYS } from '@/lib/select-terms'
import type { Currency } from '@/lib/types'

export type Line = { description: string; amountMinor: number; tax?: boolean }
const PLAN_ORDER = ['FREE', 'GROWTH', 'TEAM', 'ENTERPRISE']

export function priceOf(plan: { priceInrMinor: number; priceAedMinor: number }, currency: Currency) {
  return currency === 'INR' ? plan.priceInrMinor : plan.priceAedMinor
}

export async function unitUnlockPrice(currency: Currency) {
  return Number(await getSetting(currency === 'INR' ? 'extra_unlock_inr' : 'extra_unlock_aed'))
}

export async function rollPeriod(companyId: string) {
  const sub = await db.subscription.findUnique({ where: { companyId }, include: { plan: true } })
  const t = await now()
  if (!sub || sub.currentPeriodEnd >= t) return
  const start = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1))
  const end = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1) - 1000)
  if (sub.pendingPlanId) {
    const next = await db.plan.findUniqueOrThrow({ where: { id: sub.pendingPlanId } })
    await db.subscription.update({
      where: { companyId },
      data: { planId: next.id, pendingPlanId: null, currentPeriodStart: start, currentPeriodEnd: end },
    })
    const open = await db.role.findMany({
      where: { companyId, status: 'OPEN' },
      orderBy: { publishedAt: 'desc' },
    })
    const company = await db.company.findUniqueOrThrow({ where: { id: companyId } })
    const limit = company.trustTier === 'BASIC' ? 1 : next.openRoles
    const excess = limit === -1 ? [] : open.slice(0, Math.max(0, open.length - limit))
    if (excess.length)
      await db.role.updateMany({ where: { id: { in: excess.map((r) => r.id) } }, data: { status: 'PAUSED' } })
    const owner = await ownerOf(companyId)
    if (owner)
      await notifier.notify(owner.userId, 'PLAN_CHANGED', {
        title: `You are now on ${next.name}`,
        body: excess.length
          ? `Your plan moved to ${next.name}. We paused ${excess.map((r) => `${r.title} (${r.ref})`).join(' and ')} to fit its ${limit}-role limit.`
          : `Your plan moved to ${next.name}.`,
        href: '/r/roles',
      })
    await track('plan_downgraded', { to: next.code }, { companyId })
  } else {
    await db.subscription.update({
      where: { companyId },
      data: { currentPeriodStart: start, currentPeriodEnd: end },
    })
  }
}

export async function billingOverview(ctx: RecruiterCtx) {
  await rollPeriod(ctx.company.id)
  await retryFulfilment(ctx.company.id)
  const [sub, unlocks, open, seats, pays] = await Promise.all([
    db.subscription.findUniqueOrThrow({ where: { companyId: ctx.company.id }, include: { plan: true } }),
    unlockBalance(ctx.company.id),
    db.role.count({ where: { companyId: ctx.company.id, status: 'OPEN' } }),
    db.companyMember.count({ where: { companyId: ctx.company.id, hasSeat: true } }),
    db.payment.findMany({
      where: { companyId: ctx.company.id },
      include: { invoice: true },
      orderBy: { createdAt: 'desc' },
    }),
  ])
  const pending = sub.pendingPlanId ? await db.plan.findUnique({ where: { id: sub.pendingPlanId } }) : null
  return { sub, plan: sub.plan, pending, unlocks, open, seats, payments: pays }
}

export async function quote(
  ctx: RecruiterCtx,
  input: {
    purpose: 'SUBSCRIPTION' | 'EXTRA_UNLOCKS' | 'SELECT_FEE'
    planCode?: string
    quantity?: number
    selectRequestId?: string
  },
) {
  const currency = ctx.company.billingCurrency as Currency
  const t = await now()
  const lines: Line[] = []
  let amount = 0
  let label = ''
  let extra: Record<string, unknown> = {}
  if (input.purpose === 'SUBSCRIPTION') {
    const cur = await planFor(ctx.company.id)
    const next = await db.plan.findUnique({ where: { code: input.planCode ?? '' } })
    if (!next) return fail('VALIDATION', 'Pick a plan.')
    if (next.code === 'ENTERPRISE')
      fail('ENTERPRISE_CONTACT_ONLY', 'Enterprise is set up by the MIYO team. Write to beta@miyoglobal.com.')
    if (next.id === cur.id) fail('SAME_PLAN', `You are already on ${cur.name}.`)
    if (PLAN_ORDER.indexOf(next.code) < PLAN_ORDER.indexOf(cur.code))
      fail('VALIDATION', 'Lower plans start next month. Use Change plan to schedule it.')
    const diff = priceOf(next, currency) - priceOf(cur, currency)
    const pr = proRate(diff, t)
    amount = pr.amount
    const endDay = pr.days
    const monthShort = t.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })
    label = `${t.getUTCDate()}–${endDay} ${monthShort}`
    lines.push({
      description: `${next.name} plan, ${label} (pro-rated ${pr.left} of ${pr.days} days, upgrade from ${cur.name})`,
      amountMinor: amount,
    })
    extra = {
      planCode: next.code,
      fromCode: cur.code,
      unlockGrant: Math.max(0, next.unlocksPerMonth - cur.unlocksPerMonth),
      periodLabel: label,
      monthly: priceOf(next, currency) + taxFor(currency, ctx.company.taxId, priceOf(next, currency)).total,
      planName: next.name,
    }
  } else if (input.purpose === 'EXTRA_UNLOCKS') {
    const qty = input.quantity ?? 1
    if (![1, 5, 10, 25].includes(qty)) fail('VALIDATION', 'Buy 1, 5, 10 or 25 unlocks.')
    const unit = await unitUnlockPrice(currency)
    amount = unit * qty
    lines.push({
      description: `${qty} extra ${qty === 1 ? 'unlock' : 'unlocks'} at ${formatMoney(unit, currency)} each`,
      amountMinor: amount,
    })
    extra = { quantity: qty }
  } else {
    const req = await db.selectRequest.findFirst({
      where: { id: input.selectRequestId ?? '', companyId: ctx.company.id },
      include: { role: true },
    })
    if (!req) return fail('NOT_FOUND', 'Select request not found.')
    if (req.status !== 'AWAITING_PAYMENT') fail('CONFLICT', 'This request is already paid.')
    if (!req.approvedAt) fail('CONFLICT', 'Approve the brief before you pay.')
    amount = req.feeMinor
    lines.push({
      description: `MIYO Select shortlist: ${req.role.title} (${req.role.ref})`,
      amountMinor: amount,
    })
    extra = { selectRequestId: req.id }
  }
  const tax = taxFor(currency, ctx.company.taxId, amount)
  return { currency, amount, tax, total: amount + tax.total, lines, extra }
}

export async function createCheckout(
  ctx: RecruiterCtx,
  userId: string,
  input: Parameters<typeof quote>[1] & { returnTo?: string },
) {
  if (!ctx.canAdminBilling) fail('NOT_BILLING_ADMIN', 'Only the company owner or an admin can pay.')
  // The checkout page only takes published test cards. Verified companies pay by invoice and bank transfer,
  // which the MIYO desk records; a test payment must never look like their money.
  if ((await currentWorkspace()) === 'LIVE')
    fail(
      'INVOICE_ONLY',
      'Payments for verified companies are by invoice and bank transfer. Write to beta@miyoglobal.com and the MIYO desk will send one.',
    )
  const q = await quote(ctx, input)
  const t = await now()
  const session = await db.checkoutSession.create({
    data: {
      companyId: ctx.company.id,
      purpose: input.purpose,
      payload: q.extra as object,
      lines: [
        ...q.lines,
        ...q.tax.lines.map((l) => ({ description: l.label, amountMinor: l.amountMinor, tax: true })),
      ],
      amountMinor: q.amount,
      taxMinor: q.tax.total,
      totalMinor: q.total,
      currency: q.currency,
      status: 'OPEN',
      returnTo: input.returnTo && input.returnTo.startsWith('/r/') ? input.returnTo : null,
      expiresAt: addMinutes(t, 30),
      createdById: userId,
    },
  })
  await track(
    'checkout_created',
    { purpose: input.purpose, currency: q.currency, total: q.total },
    { userId, companyId: ctx.company.id },
  )
  if (input.purpose === 'SUBSCRIPTION')
    await track(
      'plan_change_started',
      { from: q.extra.fromCode, to: q.extra.planCode },
      { userId, companyId: ctx.company.id },
    )
  return { id: session.id, url: `/r/billing/checkout/${session.id}` }
}

export async function loadCheckout(ctx: RecruiterCtx, id: string) {
  const s = await db.checkoutSession.findFirst({ where: { id, companyId: ctx.company.id } })
  if (!s) return fail('NOT_FOUND', 'Checkout not found.')
  const t = await now()
  if (s.status === 'OPEN' && s.expiresAt <= t) {
    await db.checkoutSession.update({ where: { id }, data: { status: 'EXPIRED' } })
    s.status = 'EXPIRED'
  }
  return s
}

export async function confirmCheckout(ctx: RecruiterCtx, userId: string, id: string, input: ConfirmInput) {
  const s = await loadCheckout(ctx, id)
  if (s.status === 'EXPIRED')
    fail('CHECKOUT_EXPIRED', 'This checkout expired. Go back to Billing to start again.')
  if (s.status !== 'OPEN') fail('CHECKOUT_CLOSED', 'This checkout is already paid.')
  if (input.method === 'UPI' && s.currency !== 'INR')
    fail('METHOD_NOT_AVAILABLE', 'UPI is for INR payments only.')
  const r = await payments.confirm(s.id, input)
  if (r.fieldError)
    fail('VALIDATION', r.fieldError.message, { fields: { [r.fieldError.field]: r.fieldError.message } })
  const t = await now()
  const p = await db.payment.create({
    data: {
      companyId: ctx.company.id,
      checkoutSessionId: s.id,
      purpose: s.purpose,
      amountMinor: s.amountMinor,
      taxMinor: s.taxMinor,
      totalMinor: s.totalMinor,
      currency: s.currency,
      method: input.method,
      methodLast4OrHandle:
        input.method === 'BANK_TRANSFER' ? `MIYO-PAY-${s.id.slice(-5).toUpperCase()}` : r.handle,
      status: r.status,
      failureReason: r.reason ?? null,
      providerRef: r.providerRef,
      createdAt: t,
    },
  })
  await track(
    'payment_attempted',
    { purpose: s.purpose, method: input.method, currency: s.currency, status: r.status },
    { userId, companyId: ctx.company.id },
  )
  if (r.status === 'FAILED') {
    await track('payment_failed', { reason: r.reason }, { userId, companyId: ctx.company.id })
    const msg =
      input.method === 'CARD'
        ? `The bank declined the card ending ${r.handle.slice(-4)}. No money was taken. Try another card or UPI.`
        : 'The UPI request was declined in the app. No money was taken. Try again or use a card.'
    return fail('PAYMENT_DECLINED', msg, { paymentId: p.id })
  }
  if (r.status === 'PENDING') {
    await db.checkoutSession.update({ where: { id: s.id }, data: { status: 'COMPLETED' } })
    await notifyMany(await adminUserIds(), 'BANK_TRANSFER_PENDING', {
      title: 'Bank transfer to confirm',
      body: `${ctx.company.displayName}: ${formatMoney(s.totalMinor, s.currency as Currency)} by bank transfer.`,
      href: '/admin/payments',
    })
    return { payment: p, status: 'PENDING' as const, reference: p.methodLast4OrHandle }
  }
  const inv = await fulfil(p.id)
  if (!inv) fail('CONFLICT', 'This order was already paid or changed, so this test payment was returned.')
  return { payment: p, status: 'SUCCEEDED' as const, invoice: inv?.number ?? null, returnTo: s.returnTo }
}

export async function fulfil(paymentId: string) {
  const p = await db.payment.findUniqueOrThrow({
    where: { id: paymentId },
    include: { checkoutSession: true, company: true, invoice: true },
  })
  if (p.fulfilledAt) return p.invoice
  const t = await now()
  const s = p.checkoutSession
  const payload = json<Record<string, unknown>>(s?.payload, {})
  const inv = await db.$transaction(async (tx) => {
    if (p.purpose === 'SUBSCRIPTION') {
      const plan = await tx.plan.findUniqueOrThrow({ where: { code: String(payload.planCode) } })
      await tx.subscription.update({
        where: { companyId: p.companyId },
        data: { planId: plan.id, pendingPlanId: null, status: 'ACTIVE' },
      })
      const grant = Number(payload.unlockGrant ?? 0)
      if (grant > 0)
        await tx.unlockLedger.create({
          data: {
            companyId: p.companyId,
            delta: grant,
            bucket: 'PLAN',
            reason: 'PLAN_CHANGE_GRANT',
            periodKey: monthKey(t),
            paymentId: p.id,
          },
        })
    } else if (p.purpose === 'EXTRA_UNLOCKS') {
      await tx.unlockLedger.create({
        data: {
          companyId: p.companyId,
          delta: Number(payload.quantity ?? 1),
          bucket: 'PURCHASED',
          reason: 'PURCHASE',
          periodKey: monthKey(t),
          paymentId: p.id,
        },
      })
    } else if (p.purpose === 'SELECT_FEE') {
      // The clock starts at the later of the approved brief and this payment.
      const order = await tx.selectRequest.findUnique({ where: { id: String(payload.selectRequestId) } })
      const kickoffAt = order?.approvedAt && order.approvedAt > t ? order.approvedAt : t
      const taken = await tx.selectRequest.updateMany({
        where: { id: String(payload.selectRequestId), status: 'AWAITING_PAYMENT', feeMinor: p.amountMinor },
        data: {
          status: 'SUBMITTED',
          paymentId: p.id,
          kickoffAt,
          dueAt: new Date(kickoffAt.getTime() + SELECT_DAYS * 864e5),
        },
      })
      if (!taken.count) {
        // Paid twice, cancelled meanwhile, or the price moved: give it back rather than keep it.
        await tx.payment.update({
          where: { id: p.id },
          data: {
            status: 'REFUNDED',
            paidAt: p.paidAt ?? t,
            fulfilledAt: t,
            refundedAt: t,
            refundNote: 'This order was already paid, cancelled or re-quoted.',
          },
        })
        return null
      }
    }
    if (s) await tx.checkoutSession.update({ where: { id: s.id }, data: { status: 'COMPLETED' } })
    await tx.checkoutSession.updateMany({
      where: { companyId: p.companyId, status: 'OPEN', purpose: p.purpose, id: { not: s?.id ?? '' } },
      data: { status: 'EXPIRED' },
    })
    await tx.payment.update({
      where: { id: p.id },
      data: { status: 'SUCCEEDED', paidAt: p.paidAt ?? t, fulfilledAt: t },
    })
    return issueInvoice(
      tx,
      p,
      json<Line[]>(s?.lines, [{ description: p.purpose, amountMinor: p.amountMinor }]),
      t,
    )
  })
  if (!inv) {
    await payments.refund(p.providerRef)
    return null
  }
  const currency = p.currency as Currency
  const tax = taxFor(currency, p.company.taxId, p.amountMinor)
  await notifyMany(await memberUserIds(p.companyId), 'PAYMENT_SUCCEEDED', {
    title: 'Payment received',
    body: `Paid ${formatMoney(p.totalMinor, currency)} (${formatMoney(p.amountMinor, currency)} + ${formatMoney(p.taxMinor, currency)} ${tax.type}). Invoice ${inv.number} is in Billing.`,
    href: `/r/billing/invoices/${inv.number}`,
  })
  await track(
    'payment_succeeded',
    { purpose: p.purpose, currency, total: p.totalMinor },
    { companyId: p.companyId },
  )
  if (p.purpose === 'SUBSCRIPTION')
    await track('plan_upgraded', { from: payload.fromCode, to: payload.planCode }, { companyId: p.companyId })
  if (p.purpose === 'EXTRA_UNLOCKS')
    await track('unlocks_purchased', { qty: payload.quantity }, { companyId: p.companyId })
  if (p.purpose === 'SELECT_FEE') {
    await track(
      'select_paid',
      { currency, amount: p.totalMinor, requestId: payload.selectRequestId, simulated: true },
      { companyId: p.companyId, once: p.id },
    )
    await notifyMany(await adminUserIds(), 'SELECT_SUBMITTED', {
      title: 'New MIYO Select request',
      body: `${p.company.displayName} paid for a shortlist.`,
      href: '/admin/select',
    })
  }
  return inv
}

async function issueInvoice(
  tx: Tx,
  p: {
    id: string
    companyId: string
    currency: string
    company: { billingName: string; legalName: string; billingAddress: string; taxId: string | null }
  },
  lines: Line[],
  t: Date,
) {
  const currency = p.currency as Currency
  const n = await nextSeq(currency === 'INR' ? 'invoice_seq_in' : 'invoice_seq_ae', tx)
  const tax = taxFor(currency, p.company.taxId, 0)
  return tx.invoice.create({
    data: {
      paymentId: p.id,
      number: invoiceNumber(currency, t.getUTCFullYear(), n),
      taxType: tax.type,
      taxRateBp: tax.rateBp,
      billedTo: {
        name: p.company.billingName || p.company.legalName,
        address: p.company.billingAddress,
        taxId: p.company.taxId,
      },
      lines,
      issuedAt: t,
    },
  })
}

async function retryFulfilment(companyId: string) {
  const stuck = await db.payment.findMany({ where: { companyId, status: 'SUCCEEDED', fulfilledAt: null } })
  for (const p of stuck) await fulfil(p.id).catch(() => null)
}

export async function scheduleDowngrade(ctx: RecruiterCtx, userId: string, planCode: string) {
  if (!ctx.canAdminBilling)
    fail('NOT_BILLING_ADMIN', 'Only the company owner or an admin can change the plan.')
  const cur = await planFor(ctx.company.id)
  const next = await db.plan.findUnique({ where: { code: planCode } })
  if (!next) return fail('VALIDATION', 'Pick a plan.')
  if (PLAN_ORDER.indexOf(next.code) >= PLAN_ORDER.indexOf(cur.code))
    fail('VALIDATION', 'Pick a lower plan, or upgrade instead.')
  const sub = await db.subscription.update({
    where: { companyId: ctx.company.id },
    data: { pendingPlanId: next.id },
  })
  await track(
    'plan_downgrade_scheduled',
    { from: cur.code, to: next.code },
    { userId, companyId: ctx.company.id },
  )
  const startsOn = new Date(sub.currentPeriodEnd.getTime() + 1000)
  return {
    message: `You'll move to ${next.name} on ${formatDate(startsOn)}. You keep ${cur.name} until then.`,
  }
}

export async function cancelDowngrade(ctx: RecruiterCtx) {
  await db.subscription.update({ where: { companyId: ctx.company.id }, data: { pendingPlanId: null } })
  return { cancelled: true }
}

export async function markPaid(adminId: string, paymentId: string) {
  const p = await db.payment.findUnique({ where: { id: paymentId } })
  if (!p || p.status !== 'PENDING') return fail('CONFLICT', 'Only pending bank transfers can be marked paid.')
  const t = await now()
  await db.payment.update({ where: { id: p.id }, data: { status: 'SUCCEEDED', paidAt: t } })
  const inv = await fulfil(p.id)
  await audit(
    adminId,
    'payment.mark_paid',
    'PAYMENT',
    p.id,
    { status: 'PENDING' },
    { status: 'SUCCEEDED', invoice: inv?.number },
  )
  return { invoice: inv?.number }
}

export async function refundPayment(adminId: string, paymentId: string, note: string) {
  if (!note.trim()) fail('NOTE_REQUIRED', 'Add a note for the refund.')
  const p = await db.payment.findUnique({ where: { id: paymentId }, include: { checkoutSession: true } })
  if (!p || p.status !== 'SUCCEEDED') return fail('CONFLICT', 'Only succeeded payments can be refunded.')
  await payments.refund(p.providerRef)
  const t = await now()
  await db.payment.update({
    where: { id: p.id },
    data: { status: 'REFUNDED', refundedAt: t, refundNote: note.trim() },
  })
  const payload = json<Record<string, unknown>>(p.checkoutSession?.payload, {})
  let reversed = 0
  if (p.purpose === 'EXTRA_UNLOCKS') {
    const bal = await unlockBalance(p.companyId)
    reversed = Math.min(Number(payload.quantity ?? 0), bal.purchased)
    if (reversed > 0)
      await db.unlockLedger.create({
        data: {
          companyId: p.companyId,
          delta: -reversed,
          bucket: 'PURCHASED',
          reason: 'ADMIN_ADJUST',
          periodKey: monthKey(t),
          paymentId: p.id,
          note: `Refund: ${note.trim()}`,
          byUserId: adminId,
        },
      })
  }
  if (p.purpose === 'SELECT_FEE')
    await db.selectRequest.updateMany({
      where: { paymentId: p.id, status: { notIn: ['CLOSED', 'CANCELLED'] } },
      data: { status: 'CLOSED', outcome: 'CANCELLED', closedAt: t },
    })
  await audit(
    adminId,
    'payment.refund',
    'PAYMENT',
    p.id,
    { status: 'SUCCEEDED' },
    { status: 'REFUNDED', note, reversedUnlocks: reversed },
  )
  await track('admin_action', { action: 'payment.refund', targetType: 'PAYMENT' }, { userId: adminId })
  if (p.purpose === 'SELECT_FEE')
    await track(
      'select_refunded',
      { currency: p.currency, amount: p.totalMinor, simulated: true },
      { companyId: p.companyId, once: p.id },
    )
  return { status: 'REFUNDED', reversedUnlocks: reversed }
}
