import { beforeAll, describe, expect, it } from 'vitest'
import { db, rawDb } from '../db'
import { seed } from '../seed'
import { refundUnlock, spendUnlock, unlockBalance } from '../services/ledger'
import { recomputeReliability } from '../services/matching'
import { monthKey } from '@/lib/dates'

let kesari: string
let northbridge: string

beforeAll(async () => {
  await seed(rawDb, { quiet: true })
  kesari = (await db.company.findFirstOrThrow({ where: { logoMonogram: 'KF' } })).id
  northbridge = (await db.company.findFirstOrThrow({ where: { logoMonogram: 'NS' } })).id
}, 60_000)

describe('unlock ledger (PRD_06 §7.3)', () => {
  it('starts Kesari with exactly 1 unlock', async () => {
    const b = await unlockBalance(kesari)
    expect(b).toMatchObject({ planLeft: 1, purchased: 0, total: 1, planAllowance: 5 })
  })

  it('spends plan unlocks before purchased ones and fails at zero', async () => {
    await db.unlockLedger.create({
      data: {
        companyId: kesari,
        delta: 2,
        bucket: 'PURCHASED',
        reason: 'PURCHASE',
        periodKey: monthKey(new Date()),
      },
    })
    const first = await db.$transaction((tx) => spendUnlock(kesari, 'm-a', 'u', tx))
    const second = await db.$transaction((tx) => spendUnlock(kesari, 'm-b', 'u', tx))
    expect(first.bucket).toBe('PLAN')
    expect(second.bucket).toBe('PURCHASED')
    await db.$transaction((tx) => spendUnlock(kesari, 'm-c', 'u', tx))
    await expect(db.$transaction((tx) => spendUnlock(kesari, 'm-d', 'u', tx))).rejects.toMatchObject({
      code: 'UNLOCKS_EXHAUSTED',
    })
  })

  it('refunds once into the same bucket', async () => {
    const spend = await db.unlockLedger.findFirstOrThrow({ where: { companyId: kesari, matchId: 'm-b' } })
    const m = { id: 'm-b', companyId: kesari, unlockLedgerId: spend.id }
    expect(await refundUnlock(m, 'TEST')).toMatchObject({ delta: 1, bucket: 'PURCHASED', reason: 'REFUND' })
    expect(await refundUnlock(m, 'TEST')).toBeNull()
    expect((await unlockBalance(kesari)).purchased).toBe(1)
  })

  it('grants the monthly allowance lazily for a new month', async () => {
    const future = new Date(Date.UTC(new Date().getUTCFullYear() + 1, 0, 15))
    const b = await unlockBalance(northbridge, future)
    expect(b.planLeft).toBe(50)
    expect(
      await db.unlockLedger.count({
        where: { companyId: northbridge, reason: 'MONTHLY_GRANT', periodKey: monthKey(future) },
      }),
    ).toBe(1)
    await unlockBalance(northbridge, future)
    expect(
      await db.unlockLedger.count({
        where: { companyId: northbridge, reason: 'MONTHLY_GRANT', periodKey: monthKey(future) },
      }),
    ).toBe(1)
  })
})

describe('reliability from the seed', () => {
  it('is 80% for Northbridge and New for Kesari', async () => {
    expect(await recomputeReliability(northbridge)).toBe(80)
    expect(await recomputeReliability(kesari)).toBeNull()
  })
})
