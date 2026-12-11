import { db, lockRow, type Tx } from '../db'
import { now } from '../clock'
import { track } from '../events'
import { fail } from '@/lib/errors'
import { monthKey } from '@/lib/dates'

export async function planFor(companyId: string, tx: Tx = db) {
  const sub = await tx.subscription.findUnique({ where: { companyId }, include: { plan: true } })
  if (sub) return sub.plan
  return tx.plan.findUniqueOrThrow({ where: { code: 'FREE' } })
}

export async function ensureMonthlyGrant(companyId: string, period: string, tx: Tx = db) {
  const exists = await tx.unlockLedger.findFirst({
    where: { companyId, reason: 'MONTHLY_GRANT', periodKey: period },
  })
  if (exists) return
  const plan = await planFor(companyId, tx)
  if (plan.unlocksPerMonth <= 0) return
  await tx.unlockLedger.create({
    data: {
      companyId,
      delta: plan.unlocksPerMonth,
      bucket: 'PLAN',
      reason: 'MONTHLY_GRANT',
      periodKey: period,
    },
  })
}

export function nextResetUtc(at: Date) {
  return new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + 1, 1))
}

export async function unlockBalance(companyId: string, at?: Date, tx: Tx = db) {
  const t = at ?? (await now())
  const period = monthKey(t)
  await ensureMonthlyGrant(companyId, period, tx)
  const [planAgg, purchasedAgg, plan] = await Promise.all([
    tx.unlockLedger.aggregate({
      where: { companyId, bucket: 'PLAN', periodKey: period },
      _sum: { delta: true },
    }),
    tx.unlockLedger.aggregate({ where: { companyId, bucket: 'PURCHASED' }, _sum: { delta: true } }),
    planFor(companyId, tx),
  ])
  const planLeft = Math.max(0, planAgg._sum.delta ?? 0)
  const purchased = Math.max(0, purchasedAgg._sum.delta ?? 0)
  return {
    planLeft,
    purchased,
    total: planLeft + purchased,
    planAllowance: plan.unlocksPerMonth,
    period,
    resetsAt: nextResetUtc(t).toISOString(),
  }
}

export type Balance = Awaited<ReturnType<typeof unlockBalance>>

export async function spendUnlock(companyId: string, matchId: string, byUserId: string, tx: Tx) {
  // Parallel requests for one company queue here, so the balance check and the spend can't interleave.
  await lockRow(tx, 'Company', companyId)
  const b = await unlockBalance(companyId, undefined, tx)
  if (b.total <= 0) return fail('UNLOCKS_EXHAUSTED', 'No unlocks left.')
  const bucket = b.planLeft > 0 ? 'PLAN' : 'PURCHASED'
  return tx.unlockLedger.create({
    data: { companyId, delta: -1, bucket, reason: 'MATCH_REQUEST', periodKey: b.period, matchId, byUserId },
  })
}

export async function refundUnlock(
  match: { id: string; companyId: string; unlockLedgerId: string | null },
  reason: string,
  tx: Tx = db,
) {
  if (!match.unlockLedgerId) return null
  const spend = await tx.unlockLedger.findUnique({ where: { id: match.unlockLedgerId } })
  if (!spend) return null
  const already = await tx.unlockLedger.findFirst({ where: { matchId: match.id, reason: 'REFUND' } })
  if (already) return null
  const current = monthKey(await now())
  const periodKey = spend.bucket === 'PLAN' && spend.periodKey !== current ? current : spend.periodKey
  const row = await tx.unlockLedger.create({
    data: {
      companyId: match.companyId,
      delta: 1,
      bucket: spend.bucket,
      reason: 'REFUND',
      periodKey,
      matchId: match.id,
      note: reason,
    },
  })
  await track('unlock_refunded', { reason }, { companyId: match.companyId })
  return row
}

export async function requestsThisMonth(companyId: string, tx: Tx = db) {
  const period = monthKey(await now())
  return tx.unlockLedger.count({ where: { companyId, reason: 'MATCH_REQUEST', periodKey: period } })
}
