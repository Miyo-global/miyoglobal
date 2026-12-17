import { db, json, lockRow } from '../db'
import { currentWorkspace } from '../workspace'
import { addDays } from '../clock'
import { audit } from '../audit'
import { getSetting, nextSeq } from '../settings'
import { notifier } from '../adapters/notifications'
import { memberUserIds } from './company'
import { fail } from '@/lib/errors'
import { formatMoney } from '@/lib/money'
import type { SelectTerms } from '@/lib/select-terms'
import type { Currency } from '@/lib/types'

/**
 * Pilot money: invoices issued by hand and bank transfers the desk reconciles. Only in the verified workspace
 * with PILOT_OPERATIONS_ENABLED, so a sample company or a test checkout can never become pilot revenue,
 * whatever the sample accounts are doing. Nothing here moves money; it records what happened at the bank.
 */
export const pilotOpen = async () =>
  process.env.PILOT_OPERATIONS_ENABLED === 'true' && (await currentWorkspace()) === 'LIVE'

async function requireOpen() {
  if (!(await pilotOpen()))
    fail('PILOT_CLOSED', 'Real invoices and payments are only recorded for verified companies in the pilot.')
}

async function approvedOrder(id: string) {
  const r = await db.selectRequest.findUnique({ where: { id }, include: { company: true, role: true } })
  if (!r) return fail('NOT_FOUND', 'Order not found.')
  const terms = json<SelectTerms | null>(r.terms, null)
  if (!r.approvedAt || !terms) return fail('CONFLICT', 'The company has not approved the scope and fee yet.')
  return { r, terms }
}

/** Seller details printed on invoices. Placeholders stay marked until the business confirms them. */
export async function sellerDetails() {
  const [name, address, taxId, bank, approved] = await Promise.all(
    [
      'seller_legal_name',
      'seller_address',
      'seller_tax_id',
      'seller_bank_details',
      'seller_details_approved',
    ].map((k) => getSetting(k)),
  )
  return { name, address, taxId, bank, approved: approved === 'true' && !!name && !!bank }
}

export async function issueInvoice(adminId: string, requestId: string, v: { dueInDays?: number } = {}) {
  await requireOpen()
  const { r, terms } = await approvedOrder(requestId)
  if (r.status !== 'AWAITING_PAYMENT') fail('CONFLICT', 'Only an unpaid order gets an invoice.')
  if (await db.paymentRequest.count({ where: { requestId, status: 'ISSUED' } }))
    fail('CONFLICT', 'This order already has an open invoice. Cancel it first to issue a new one.')
  const seller = await sellerDetails()
  if (!seller.approved)
    fail(
      'CONFLICT',
      'Seller and bank details are not confirmed in Settings. Confirm them before issuing an invoice.',
    )
  const issuedOn = new Date()
  const row = await db.$transaction(async (tx) => {
    // One open invoice per order, even for two clicks at once: the company row lock serialises them.
    await lockRow(tx, 'Company', r.companyId)
    if (await tx.paymentRequest.count({ where: { requestId, status: 'ISSUED' } }))
      fail('CONFLICT', 'This order already has an open invoice. Cancel it first to issue a new one.')
    const n = await nextSeq(r.feeCurrency === 'AED' ? 'pilot_invoice_seq_ae' : 'pilot_invoice_seq_in', tx)
    return tx.paymentRequest.create({
      data: {
        requestId,
        number: `MIYO-P-${r.feeCurrency === 'AED' ? 'AE' : 'IN'}-${issuedOn.getUTCFullYear()}-${String(n).padStart(4, '0')}`,
        currency: terms.currency,
        amountMinor: terms.feeMinor,
        taxMinor: terms.taxMinor,
        totalMinor: terms.totalMinor,
        billedTo: {
          name: r.company.billingName || r.company.legalName,
          address: r.company.billingAddress,
          taxId: r.company.taxId,
        },
        issuedOn,
        dueOn: addDays(issuedOn, v.dueInDays ?? 7),
        issuedById: adminId,
      },
    })
  })
  await audit(adminId, 'pilot.invoice_issued', 'SELECT_REQUEST', requestId, undefined, {
    number: row.number,
    totalMinor: row.totalMinor,
    currency: row.currency,
  })
  for (const uid of await memberUserIds(r.companyId))
    await notifier.notify(uid, 'INVOICE_ISSUED', {
      title: `Invoice ${row.number} for MIYO Select`,
      body: `${formatMoney(row.totalMinor, row.currency as Currency)} for ${r.role.title}. Pay by bank transfer and quote ${row.number}. The seven days start once payment is confirmed.`,
      href: `/r/select/${requestId}`,
    })
  return row
}

export async function cancelInvoice(adminId: string, invoiceId: string, reason: string) {
  await requireOpen()
  if (!reason.trim()) fail('NOTE_REQUIRED', 'Give a reason.')
  const n = await db.paymentRequest.updateMany({
    where: { id: invoiceId, status: 'ISSUED' },
    data: { status: 'CANCELLED', cancelledAt: new Date(), cancelReason: reason.trim() },
  })
  if (!n.count) fail('CONFLICT', 'Only an open invoice can be cancelled.')
  await audit(adminId, 'pilot.invoice_cancelled', 'PAYMENT_REQUEST', invoiceId, undefined, { reason })
  return { cancelled: true }
}

/** A bank receipt for an approved, invoiced order. Starts the seven days. Refuses duplicates and mismatches. */
export async function recordExternalPayment(
  adminId: string,
  id: string,
  v: { reference: string; currency: string; amountMinor: number; receivedOn: Date; payerName?: string },
) {
  await requireOpen()
  const { r, terms } = await approvedOrder(id)
  if (r.status !== 'AWAITING_PAYMENT')
    return fail('CONFLICT', 'Only an approved, unpaid order can be marked as paid.')
  if (v.currency !== r.feeCurrency || v.amountMinor !== terms.totalMinor)
    return fail('VALIDATION', 'The amount and currency must match the approved terms.')
  if (v.receivedOn > new Date()) return fail('VALIDATION', 'The date received cannot be in the future.')
  const reference = v.reference.trim()
  if (await db.externalPayment.count({ where: { reference } }))
    return fail('CONFLICT', 'That reference is already recorded.')
  const invoice = await db.paymentRequest.findFirst({ where: { requestId: id, status: 'ISSUED' } })
  if (!invoice) return fail('CONFLICT', 'Issue an invoice for this order first.')
  const start = r.approvedAt! > v.receivedOn ? r.approvedAt! : v.receivedOn
  const row = await db.$transaction(async (tx) => {
    const n = await tx.selectRequest.updateMany({
      where: { id, status: 'AWAITING_PAYMENT' },
      data: { status: 'SUBMITTED', kickoffAt: start, dueAt: addDays(start, terms.days) },
    })
    if (!n.count) return fail('CONFLICT', 'This order was paid a moment ago.')
    await tx.paymentRequest.update({ where: { id: invoice.id }, data: { status: 'PAID' } })
    return tx.externalPayment.create({
      data: {
        requestId: id,
        reference,
        currency: v.currency,
        amountMinor: v.amountMinor,
        receivedOn: v.receivedOn,
        recordedById: adminId,
        invoiceNumber: invoice.number,
        payerName: v.payerName?.trim() ?? '',
      },
    })
  })
  await audit(adminId, 'select.external_payment', 'SELECT_REQUEST', id, undefined, {
    reference: row.reference,
    invoice: invoice.number,
    amountMinor: row.amountMinor,
  })
  for (const uid of await memberUserIds(r.companyId))
    await notifier.notify(uid, 'PAYMENT_CONFIRMED', {
      title: 'Payment received: your search has started',
      body: `We received ${formatMoney(row.amountMinor, row.currency as Currency)} for invoice ${invoice.number}. Your shortlist for ${r.role.title} is due within ${terms.days} days.`,
      href: `/r/select/${id}`,
    })
  return { id: row.id }
}

/** A receipt recorded by mistake (wrong order, bounced transfer). Does not return money; record a refund for that. */
export async function reverseExternalPayment(adminId: string, paymentId: string, v: { reason: string }) {
  await requireOpen()
  if (!v.reason.trim()) fail('NOTE_REQUIRED', 'Give a reason.')
  const p = await db.externalPayment.findUnique({ where: { id: paymentId } })
  if (!p || p.reversedAt) return fail('CONFLICT', 'That receipt is already reversed.')
  if (p.refundedAt)
    return fail('CONFLICT', 'A refund is recorded for this receipt; it cannot also be reversed.')
  const n = await db.externalPayment.updateMany({
    where: { id: paymentId, reversedAt: null, refundedAt: null },
    data: { reversedAt: new Date(), reversalReason: v.reason.trim(), reversedById: adminId },
  })
  if (!n.count) return fail('CONFLICT', 'That receipt is already reversed.')
  await audit(adminId, 'pilot.receipt_reversed', 'EXTERNAL_PAYMENT', paymentId, undefined, {
    reason: v.reason,
  })
  return { reversed: true }
}

/** Money MIYO sent back. Records the bank reference once; at most the amount received. */
export async function recordRefund(
  adminId: string,
  paymentId: string,
  v: { amountMinor: number; reference: string; reason: string },
) {
  await requireOpen()
  if (!v.reason.trim()) fail('NOTE_REQUIRED', 'Give a reason.')
  const p = await db.externalPayment.findUnique({
    where: { id: paymentId },
    include: { request: { include: { role: true } } },
  })
  if (!p) return fail('NOT_FOUND', 'Receipt not found.')
  if (p.refundedAt) return fail('CONFLICT', 'A refund is already recorded for this receipt.')
  if (p.reversedAt) return fail('CONFLICT', 'This receipt was reversed; there is nothing to refund.')
  if (v.amountMinor <= 0 || v.amountMinor > p.amountMinor)
    return fail('VALIDATION', 'A refund is more than zero and at most the amount received.')
  const reference = v.reference.trim()
  if (await db.externalPayment.count({ where: { refundRef: reference } }))
    return fail('CONFLICT', 'That refund reference is already recorded.')
  const n = await db.externalPayment.updateMany({
    where: { id: paymentId, refundedAt: null, reversedAt: null },
    data: {
      refundedAt: new Date(),
      refundMinor: v.amountMinor,
      refundRef: reference,
      refundReason: v.reason.trim(),
      refundedById: adminId,
    },
  })
  if (!n.count) return fail('CONFLICT', 'A refund is already recorded for this receipt.')
  await audit(adminId, 'pilot.refund_recorded', 'EXTERNAL_PAYMENT', paymentId, undefined, {
    amountMinor: v.amountMinor,
    reference,
    reason: v.reason,
  })
  for (const uid of await memberUserIds(p.request.companyId))
    await notifier.notify(uid, 'REFUND_CONFIRMED', {
      title: 'Refund sent',
      body: `We sent back ${formatMoney(v.amountMinor, p.currency as Currency)} for ${p.request.role.title}. Bank reference ${reference}.`,
      href: `/r/select/${p.requestId}`,
    })
  return { refunded: true }
}

export async function pilotLedger() {
  const [invoices, receipts] = await Promise.all([
    db.paymentRequest.findMany({
      include: { request: { include: { company: true, role: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    db.externalPayment.findMany({
      include: { request: { include: { company: true, role: true } } },
      orderBy: { createdAt: 'desc' },
    }),
  ])
  const unpaid = await db.selectRequest.findMany({
    where: { status: 'AWAITING_PAYMENT', approvedAt: { not: null } },
    include: { company: true, role: true, invoices: { where: { status: 'ISSUED' } } },
    orderBy: { approvedAt: 'asc' },
  })
  return { invoices, receipts, unpaid, seller: await sellerDetails(), open: await pilotOpen() }
}

/**
 * Pilot figures for the desk, from bank receipts only. One-time fees: never shown as monthly or recurring
 * revenue, and each currency stays separate (no conversion). Reversed receipts count for nothing.
 */
export async function pilotFigures() {
  const receipts = await db.externalPayment.findMany({
    where: { reversedAt: null },
    include: {
      request: {
        select: {
          status: true,
          dueAt: true,
          shortlistSharedAt: true,
          deskMinutes: true,
          deliveryCostMinor: true,
        },
      },
    },
  })
  const by = new Map<
    string,
    {
      received: number
      refunded: number
      orders: number
      costed: number
      contribution: number
      minutes: number
    }
  >()
  for (const p of receipts) {
    const c = by.get(p.currency) ?? {
      received: 0,
      refunded: 0,
      orders: 0,
      costed: 0,
      contribution: 0,
      minutes: 0,
    }
    c.received += p.amountMinor
    c.refunded += p.refundMinor ?? 0
    c.orders += 1
    if (p.request.deskMinutes !== null) {
      c.costed += 1
      c.minutes += p.request.deskMinutes
      c.contribution += p.amountMinor - (p.refundMinor ?? 0) - (p.request.deliveryCostMinor ?? 0)
    }
    by.set(p.currency, c)
  }
  const delivered = receipts.filter((p) => p.request.shortlistSharedAt && p.request.dueAt)
  return {
    currencies: [...by.entries()].map(([currency, c]) => ({ currency, ...c, net: c.received - c.refunded })),
    paidOrders: receipts.length,
    delivered: delivered.length,
    onTime: delivered.filter((p) => p.request.shortlistSharedAt! <= p.request.dueAt!).length,
  }
}
