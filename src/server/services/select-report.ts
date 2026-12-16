import { db } from '../db'
import { now } from '../clock'

export type SelectReport = Awaited<ReturnType<typeof selectReport>>

/**
 * Select numbers, counted from orders, payments, permissions and interviews. Events are never summed here, so
 * a duplicate event cannot change a total. Every payment in this workspace is a test, so "paid" means a test
 * payment that went through and was not refunded; real receipts are a separate, empty line.
 */
export async function selectReport() {
  const t = await now()
  const orders = await db.selectRequest.findMany({
    include: {
      role: true,
      company: true,
      entries: { where: { publishedAt: { not: null } } },
      permissions: true,
      _count: { select: { entries: true } },
      externalPayments: { where: { reversedAt: null } },
    },
    orderBy: { createdAt: 'asc' },
  })
  const payments = new Map(
    (
      await db.payment.findMany({
        where: { id: { in: orders.map((o) => o.paymentId).filter((x): x is string => !!x) } },
      })
    ).map((p) => [p.id, p]),
  )
  const matches = new Map(
    (
      await db.match.findMany({
        where: {
          id: { in: orders.flatMap((o) => o.entries.map((e) => e.matchId)).filter((x): x is string => !!x) },
        },
        include: { interviews: true },
      })
    ).map((m) => [m.id, m]),
  )
  const rows = orders.map((o) => {
    const p = o.paymentId ? payments.get(o.paymentId) : undefined
    const ms = o.entries.map((e) => (e.matchId ? matches.get(e.matchId) : undefined)).filter((m) => !!m)
    const chosen = (status: string[]) =>
      ms.filter((m) => m.interviews.some((i) => status.includes(i.status))).length
    return {
      id: o.id,
      role: o.role.title,
      company: o.company.displayName,
      companyId: o.companyId,
      currency: o.feeCurrency as 'INR' | 'AED',
      approved: !!o.approvedAt,
      paid: p?.status === 'SUCCEEDED',
      refunded: p?.status === 'REFUNDED',
      feeMinor: p?.status === 'SUCCEEDED' ? p.amountMinor : 0,
      refundMinor: p?.status === 'REFUNDED' ? p.amountMinor : 0,
      due:
        !!o.dueAt &&
        !(o.outcome === 'CANCELLED' && !o._count.entries) &&
        (o.dueAt <= t || !!o.shortlistSharedAt),
      onTime: !!o.shortlistSharedAt && !!o.dueAt && o.shortlistSharedAt <= o.dueAt && o.entries.length >= 3,
      agreed: new Set(
        o.permissions
          .filter((x) => x.kind === 'SHORTLIST' && x.decidedAt && x.status !== 'DECLINED')
          .map((x) => x.candidateId),
      ).size,
      withdrew: new Set(o.permissions.filter((x) => x.status === 'REVOKED').map((x) => x.candidateId)).size,
      delivered: o.entries.length,
      selected: o.entries.filter((e) => e.decision === 'INTERVIEW').length,
      scheduled: chosen(['CONFIRMED', 'DONE', 'NO_SHOW']),
      held: chosen(['DONE']),
      hired: ms.filter((m) => m.status === 'HIRED').length,
    }
  })
  const sum = (k: 'delivered' | 'selected' | 'scheduled' | 'held' | 'hired' | 'agreed' | 'withdrew') =>
    rows.reduce((n, r) => n + r[k], 0)
  const money = (c: 'INR' | 'AED', k: 'feeMinor' | 'refundMinor') =>
    rows.filter((r) => r.currency === c).reduce((n, r) => n + r[k], 0)
  const ordered = rows.filter((r) => r.paid || r.refunded)
  const perCompany = new Map<string, number>()
  for (const r of rows.filter((x) => x.paid))
    perCompany.set(r.companyId, (perCompany.get(r.companyId) ?? 0) + 1)
  return {
    rows,
    totals: {
      approved: rows.filter((r) => r.approved).length,
      ordered: ordered.length,
      paid: rows.filter((r) => r.paid).length,
      refunded: rows.filter((r) => r.refunded).length,
      payingCompanies: perCompany.size,
      repeatCompanies: [...perCompany.values()].filter((n) => n > 1).length,
      due: ordered.filter((r) => r.due).length,
      onTime: ordered.filter((r) => r.due && r.onTime).length,
      agreed: sum('agreed'),
      withdrew: sum('withdrew'),
      delivered: sum('delivered'),
      selected: sum('selected'),
      scheduled: sum('scheduled'),
      held: sum('held'),
      hired: sum('hired'),
      testFees: { INR: money('INR', 'feeMinor'), AED: money('AED', 'feeMinor') },
      testRefunds: { INR: money('INR', 'refundMinor'), AED: money('AED', 'refundMinor') },
      realReceipts: orders.reduce((n, o) => n + o.externalPayments.length, 0),
    },
  }
}
