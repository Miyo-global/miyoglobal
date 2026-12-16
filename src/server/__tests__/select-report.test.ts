import { beforeAll, describe, expect, it } from 'vitest'
import { rawDb } from '../db'
import { seed } from '../seed'
import { track } from '../events'
import { selectReport } from '../services/select-report'

beforeAll(() => seed(rawDb, { quiet: true }), 30_000)

describe('Select numbers match the sample orders', () => {
  it('counts paid, refunded, delivered and held from records', async () => {
    const { totals: n } = await selectReport()
    expect(n).toMatchObject({
      approved: 5,
      ordered: 4,
      paid: 3,
      refunded: 1,
      payingCompanies: 2,
      repeatCompanies: 1,
      due: 3,
      onTime: 2,
      delivered: 7,
      withdrew: 1,
      selected: 1,
      scheduled: 1,
      held: 0,
      hired: 0,
      realReceipts: 0,
      testFees: { INR: 2500000, AED: 219800 },
      testRefunds: { INR: 0, AED: 109900 },
    })
  })

  it('ignores a duplicate event', async () => {
    const before = await selectReport()
    await track('select_paid', { amount: 999 }, { once: 'same-payment' })
    await track('select_paid', { amount: 999 }, { once: 'same-payment' })
    expect(await rawDb.event.count({ where: { id: 'select_paid:same-payment' } })).toBe(1)
    expect((await selectReport()).totals).toEqual(before.totals)
  })
})
