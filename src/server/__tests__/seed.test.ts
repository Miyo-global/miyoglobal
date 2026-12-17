import { beforeAll, describe, expect, it } from 'vitest'
import { Prisma } from '@prisma/client'
import { existsSync } from 'node:fs'
import { SAMPLE_DECK, SAMPLE_PEOPLE } from '@/lib/sample-people'
import { rawDb as db } from '../db'
import { SHARED_DB } from '../runtime'
import { seed } from '../seed'
import { applyFixtures } from '../seed/fixtures'
import { CANDIDATES } from '../seed/people'

const T = new Date('2026-12-16T09:00:00Z')

/** Tables the seed leaves empty on purpose. */
const EMPTY = new Set([
  'SelectBriefDraft', // drafts are private work in progress
  'ExternalPayment', // real money, verified pilot only
  'PaymentRequest', // real invoices, verified pilot only
  'EmailDelivery', // real mail, verified people only
  'DataRequest', // real people's export and erasure requests
  'AuthTwoFactor', // desk staff authenticator secrets
  'CheckoutSession', // short-lived, created when someone pays
  ...(SHARED_DB ? [] : ['MediaObject']), // local runs keep media on disk
  'AuthUser', // real people only, never seeded
  'AuthSession',
  'AuthIdentity',
  'AuthVerification',
  'AuthRateLimit',
  'AuthAudit',
])

type Counter = { count: () => Promise<number>; findMany: (a?: object) => Promise<Record<string, unknown>[]> }
const table = (model: string) =>
  (db as unknown as Record<string, Counter>)[model[0].toLowerCase() + model.slice(1)]
const models = Prisma.dmmf.datamodel.models.map((m) => m.name)
const counts = async () =>
  Object.fromEntries(await Promise.all(models.map(async (m) => [m, await table(m).count()] as const)))

beforeAll(async () => {
  // The seed never touches real accounts, so clear what other test files left there.
  await db.authUser.deleteMany()
  await db.authVerification.deleteMany()
  await db.authRateLimit.deleteMany()
  await db.authAudit.deleteMany()
  // Nor the verified workspace: clear what the verified-workspace tests left there.
  await db.emailDelivery.deleteMany()
  await db.user.deleteMany({ where: { workspace: 'LIVE' } })
  await seed(db, { now: T, quiet: true })
}, 60_000)

describe('sample world', () => {
  it('fills every table or says why not, and a second run matches the first', async () => {
    const first = await counts()
    for (const m of models) expect(first[m] === 0, `${m}: ${first[m]}`).toBe(EMPTY.has(m))
    if (process.env.SEED_REPORT) console.log(JSON.stringify(first, null, 1))
    await seed(db, { now: T, quiet: true })
    expect(await counts()).toEqual(first)
    const again = await applyFixtures(db, { now: T })
    expect([again.created, again.updated]).toEqual([[], []])
    expect(await counts()).toEqual(first)
  }, 60_000)

  it('has 27 people, 17 published pitches with their own portraits, and Neha stays hidden', async () => {
    expect(await db.user.count()).toBe(27)
    expect(SAMPLE_DECK).toHaveLength(17)
    expect(new Set(SAMPLE_PEOPLE.map((p) => p.portrait)).size).toBe(18)
    for (const p of SAMPLE_PEOPLE) {
      expect(existsSync(`public${p.portrait}`)).toBe(true)
      const c = CANDIDATES.find((x) => x.seedKey === p.key)!
      expect([p.name, p.title, p.city, p.years, p.noticeDays, p.quote]).toEqual([
        `${c.first} ${c.last[0]}.`,
        c.title,
        c.city,
        c.years,
        c.notice,
        c.pullQuote,
      ])
      expect(p.published).toBe(c.visibility === 'PUBLISHED')
    }
    expect(await db.candidateProfile.count({ where: { visibility: 'PUBLISHED' } })).toBe(17)
    expect(SAMPLE_DECK.some((p) => p.key === 'cand-neha')).toBe(false)
  })

  it('keeps every ledger at or above zero, and every paid Select order tied to one payment', async () => {
    for (const c of await db.company.findMany({ include: { ledger: true } })) {
      const keys = new Set(c.ledger.map((l) => `${l.bucket}:${l.bucket === 'PLAN' ? l.periodKey : ''}`))
      for (const k of keys) {
        const [bucket, period] = k.split(':')
        const sum = c.ledger
          .filter((l) => l.bucket === bucket && (!period || l.periodKey === period))
          .reduce((a, l) => a + l.delta, 0)
        expect(sum, `${c.displayName} ${k}`).toBeGreaterThanOrEqual(0)
      }
    }
    for (const r of await db.selectRequest.findMany()) {
      if (r.status === 'AWAITING_PAYMENT') expect(r.paymentId).toBeNull()
      else {
        const p = await db.payment.findUniqueOrThrow({ where: { id: r.paymentId! } })
        expect([p.amountMinor, p.currency, p.companyId]).toEqual([r.feeMinor, r.feeCurrency, r.companyId])
      }
    }
  })

  it('shows a ready AED shortlist of 4 people who all agreed, and one revoked entry elsewhere', async () => {
    const r = await db.selectRequest.findFirstOrThrow({
      where: { status: 'SHORTLIST_READY' },
      include: { entries: true, permissions: true },
    })
    expect(r.entries).toHaveLength(4)
    for (const e of r.entries)
      expect(
        r.permissions.some(
          (p) => p.candidateId === e.candidateId && p.kind === 'SHORTLIST' && p.status === 'GRANTED',
        ),
      ).toBe(true)
    expect(await db.selectPermission.count({ where: { status: 'REVOKED' } })).toBe(1)
  })

  it('never carries a deliverable address or a live webhook', async () => {
    for (const u of await db.user.findMany()) expect(u.email).toMatch(/\.example$/)
    for (const w of await db.outboundWebhook.findMany()) expect(w.status).toBe('MOCK_SENT')
  })
})
