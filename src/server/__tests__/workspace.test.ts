import { beforeAll, describe, expect, it } from 'vitest'
import { db, rawDb } from '../db'
import { disposableReason } from '../disposable'
import { seed } from '../seed'
import { PERSONAS } from '../seed/personas'
import { safeNext, signInPersona } from '../services/auth'

let legacyUser: string
let legacyCompany: string

beforeAll(async () => {
  process.env.DEMO_LOGIN_ENABLED = 'true'
  await seed(rawDb, { quiet: true })
  const u = await rawDb.user.create({
    data: {
      email: 'legacy@tester.example',
      fullName: 'Legacy Tester',
      role: 'CANDIDATE',
      onboardingStep: 'DONE',
      candidate: {
        create: { firstName: 'Legacy', lastName: 'Tester', visibility: 'PUBLISHED' },
      },
    },
  })
  legacyUser = u.id
  const owner = await rawDb.user.create({
    data: { email: 'owner@legacy.example', fullName: 'Legacy Owner', role: 'RECRUITER' },
  })
  const c = await rawDb.company.create({
    data: {
      legalName: 'Legacy',
      displayName: 'Legacy',
      slug: 'legacy',
      country: 'IN',
      entityType: 'LLP',
      domain: 'legacy.example',
      logoMonogram: 'LG',
      members: { create: { userId: owner.id, memberRole: 'OWNER' } },
    },
  })
  legacyCompany = c.id
}, 60_000)

describe('demo workspace fence', () => {
  it('hides legacy people and companies from every demo read', async () => {
    expect(await db.user.findUnique({ where: { id: legacyUser } })).toBeNull()
    expect(await db.candidateProfile.count({ where: { firstName: 'Legacy' } })).toBe(0)
    expect(await db.company.findFirst({ where: { id: legacyCompany } })).toBeNull()
    expect(await rawDb.user.count({ where: { seedKey: null } })).toBe(2)
  })

  it('refuses demo writes to legacy records, inside transactions too', async () => {
    await expect(
      db.user.update({ where: { id: legacyUser }, data: { status: 'SUSPENDED' } }),
    ).rejects.toThrow()
    const n = await db.$transaction((tx) =>
      tx.user.updateMany({ where: { id: legacyUser }, data: { status: 'SUSPENDED' } }),
    )
    expect(n.count).toBe(0)
    expect((await rawDb.user.findUniqueOrThrow({ where: { id: legacyUser } })).status).toBe('ACTIVE')
  })

  it('hides a legacy person who joined a sample company', async () => {
    const kavya = await rawDb.companyMember.findFirstOrThrow({ where: { user: { seedKey: 'rec-kavya' } } })
    const m = await rawDb.companyMember.create({
      data: { companyId: kavya.companyId, userId: legacyUser, memberRole: 'HIRING_MANAGER' },
    })
    expect(await db.companyMember.findMany({ where: { companyId: kavya.companyId } })).toHaveLength(2)
    await expect(db.companyMember.update({ where: { id: m.id }, data: { hasSeat: true } })).rejects.toThrow()
  })

  it('keeps a caller’s own AND filter', async () => {
    const rows = await db.user.findMany({ where: { AND: [{ role: 'ADMIN' }, { country: 'AE' }] } })
    expect(rows.map((r) => r.seedKey)).toEqual(['admin-yusuf'])
  })
})

describe('sample picker', () => {
  it('signs in all 15 sample people and nobody else', async () => {
    expect(PERSONAS).toHaveLength(15)
    for (const p of PERSONAS) expect((await signInPersona(p.seedKey)).user.fullName).toBe(p.name)
    for (const k of ['cand-vikram', 'invited-x', legacyUser, ''])
      await expect(signInPersona(k)).rejects.toMatchObject({ code: 'NO_DEMO_ACCOUNT' })
  })

  it('only follows local paths that belong to the signed-in role', () => {
    expect(safeNext('/r/select', 'RECRUITER')).toBe('/r/select')
    for (const bad of ['//evil.example', '/\\evil.example', 'https://evil.example', '/r/ x', '/c/home'])
      expect(safeNext(bad, 'RECRUITER')).toBeNull()
  })
})

describe('disposable database guard', () => {
  it('allows only local targets', () => {
    expect(disposableReason({ DATABASE_URL: 'file:./dev.db' })).toBeNull()
    expect(disposableReason({ BETA_DATABASE_URL: 'postgresql://u:p@localhost:5432/x' })).toBeNull()
    expect(disposableReason({ VERCEL: '1', MIYO_BUILD: '1', NEXT_PUBLIC_ENV: 'beta' })).toBeNull()
    expect(disposableReason({ VERCEL: '1' })).toMatch(/hosted/)
    expect(disposableReason({ NEXT_PUBLIC_ENV: 'beta' })).toMatch(/beta/)
    expect(
      disposableReason({ MIYO_BUILD: '1', VERCEL: '1', BETA_DATABASE_URL: 'postgresql://u:p@db.example/x' }),
    ).toMatch(/not on this machine/)
    expect(disposableReason({ BETA_DATABASE_URL: 'not a url' })).toMatch(/could not be read/)
  })
})
