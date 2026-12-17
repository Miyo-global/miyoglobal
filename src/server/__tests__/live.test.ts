import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { rmSync } from 'node:fs'
import { createOTP } from '@better-auth/utils/otp'
import { base32 } from '@better-auth/utils/base32'
import { db, liveDb, rawDb } from '../db'
import { inWorkspace } from '../workspace'
import { seed } from '../seed'
import { chooseIntent, resetAccountAuth } from '../accounts/auth'
import { MAIL_SINK } from '../accounts/mail'
import { enterApp, livePersonFor } from '../accounts/bridge'
import { liveSessionUser } from '../auth/session'
import { deskAllows, deskArea } from '@/lib/desk-roles'
import { Client, ENV, PASSWORD, lastCode } from './helpers/auth-client'

async function verified(c: Client, email: string) {
  expect((await c.call('/sign-up/email', { email, password: PASSWORD, name: 'Asha Rao' })).status).toBe(200)
  await c.call('/email-otp/verify-email', { email, otp: lastCode(email), password: PASSWORD })
  expect((await c.call('/sign-in/email', { email, password: PASSWORD })).status).toBe(200)
  return (await c.session())!
}

beforeAll(async () => {
  process.env.DEMO_LOGIN_ENABLED = 'true'
  await seed(rawDb, { quiet: true })
}, 60_000)

beforeEach(async () => {
  Object.assign(process.env, ENV)
  rmSync(MAIL_SINK, { force: true })
  await rawDb.authRateLimit.deleteMany()
  await rawDb.authUser.deleteMany()
  await rawDb.user.deleteMany({ where: { workspace: 'LIVE' } })
  resetAccountAuth()
})

describe('verified workspace', () => {
  it('turns a confirmed sign-up into a real person only after they choose, never into a sample one', async () => {
    const c = new Client()
    const s = await verified(c, 'asha@mailbox.example')
    expect(await livePersonFor(s.user)).toBeNull()
    expect(await enterApp(s.user, s.session.id, null)).toEqual({ kind: 'redirect', to: '/account' })
    expect(await chooseIntent(s.user.id, 'CANDIDATE')).toBe(true)
    const me = (await c.session())!
    const r = await enterApp({ ...me.user, intent: 'CANDIDATE' }, me.session.id, '/c/home')
    expect(r).toMatchObject({ kind: 'session', role: 'CANDIDATE', to: '/onboarding?next=%2Fc%2Fhome' })
    const person = await rawDb.user.findFirstOrThrow({ where: { authUserId: s.user.id } })
    expect(person).toMatchObject({ workspace: 'LIVE', seedKey: null, email: 'asha@mailbox.example' })
    // Same address as a sample-free legacy row is fine: workspaces keep their own addresses.
    expect(await liveSessionUser(person.id, me.session.id)).toMatchObject({ id: person.id })
  })

  it('ends the app session when the verified session ends', async () => {
    const c = new Client()
    const s = await verified(c, 'rev@mailbox.example')
    await chooseIntent(s.user.id, 'COMPANY')
    const u = (await livePersonFor({ ...s.user, intent: 'COMPANY' }))!
    expect(await liveSessionUser(u.id, s.session.id)).not.toBeNull()
    await c.call('/revoke-sessions', {})
    expect(await liveSessionUser(u.id, s.session.id)).toBeNull()
    process.env.ACCOUNTS_ENABLED = 'false'
    expect(await liveSessionUser(u.id, s.session.id)).toBeNull()
  })

  it('keeps the two workspaces apart in both directions', async () => {
    const c = new Client()
    const s = await verified(c, 'iso@mailbox.example')
    await chooseIntent(s.user.id, 'CANDIDATE')
    const real = (await livePersonFor({ ...s.user, intent: 'CANDIDATE' }))!
    await inWorkspace('LIVE', () =>
      db.candidateProfile.create({ data: { userId: real.id, firstName: 'Iso', lastName: 'Real' } }),
    )
    const sample = await rawDb.user.findFirstOrThrow({ where: { seedKey: { not: null } } })

    // The sample desk and every sample page: no real person, no real profile.
    expect(await inWorkspace('DEMO', () => db.user.findUnique({ where: { id: real.id } }))).toBeNull()
    expect(await db.candidateProfile.count({ where: { firstName: 'Iso' } })).toBe(0)
    await expect(
      inWorkspace('DEMO', () => db.user.update({ where: { id: real.id }, data: { fullName: 'x' } })),
    ).rejects.toThrow()
    // The real side: no sample person, no sample company, no legacy row.
    expect(await liveDb.user.findUnique({ where: { id: sample.id } })).toBeNull()
    expect(await liveDb.company.count()).toBe(0)
    expect(await liveDb.candidateProfile.count()).toBe(1)
    // Creates are stamped with the workspace, and a real person can never carry a seedKey.
    await expect(
      inWorkspace('LIVE', () =>
        db.user.create({ data: { email: 'x@y.example', fullName: 'X', role: 'CANDIDATE', seedKey: 'p1' } }),
      ),
    ).rejects.toThrow(/seedKey/)
    const ev = await inWorkspace('LIVE', () =>
      db.event.create({ data: { name: 'probe', workspace: 'DEMO' } }),
    )
    expect(ev.workspace).toBe('LIVE')
    expect(await inWorkspace('DEMO', () => db.event.count({ where: { name: 'probe' } }))).toBe(0)
  })

  it('opens the desk only to provisioned staff who passed a second factor, and only their part', async () => {
    await rawDb.user.create({
      data: {
        workspace: 'LIVE',
        email: 'ops@miyo.example',
        fullName: 'Ops',
        role: 'ADMIN',
        staffRole: 'FINANCE',
        onboardingStep: 'DONE',
      },
    })
    const c = new Client()
    const s = await verified(c, 'ops@miyo.example')
    expect(await enterApp(s.user, s.session.id, null)).toEqual({
      kind: 'redirect',
      to: '/account?setup=two-factor',
    })
    const en = await c.call('/two-factor/enable', { password: PASSWORD })
    const { totpURI } = (await en.json()) as { totpURI: string }
    const secret = new TextDecoder().decode(base32.decode(new URL(totpURI).searchParams.get('secret')!))
    const v = await c.call('/two-factor/verify-totp', { code: await createOTP(secret).totp() })
    expect(v.status, await v.clone().text()).toBe(200)

    // Sign in again: password alone is not enough.
    const d = new Client()
    const first = await d.call('/sign-in/email', { email: 'ops@miyo.example', password: PASSWORD })
    expect(await first.json()).toMatchObject({ twoFactorRedirect: true })
    expect(await d.session()).toBeNull()
    expect((await d.call('/two-factor/verify-totp', { code: '000000', trustDevice: true })).status).toBe(400)
    expect((await d.call('/two-factor/verify-totp', { code: await createOTP(secret).totp() })).status).toBe(
      200,
    )
    const ds = (await d.session())!
    const r = await enterApp(ds.user, ds.session.id, '/admin/payments')
    expect(r).toMatchObject({ kind: 'session', role: 'ADMIN', to: '/admin/payments' })
    const staff = await rawDb.user.findFirstOrThrow({
      where: { email: 'ops@miyo.example', workspace: 'LIVE' },
    })
    expect(await liveSessionUser(staff.id, ds.session.id)).not.toBeNull()
    // The first session (made before the second factor existed) never opens the desk.
    expect(await liveSessionUser(staff.id, s.session.id)).toBeNull()

    expect(deskAllows('FINANCE', deskArea('/api/admin/select/abc/external-payment')!, true)).toBe(true)
    expect(deskAllows('FINANCE', deskArea('/api/admin/select/abc/publish')!, true)).toBe(false)
    expect(deskAllows('RECRUITER', deskArea('/admin/payments')!, false)).toBe(false)
    expect(deskAllows('VERIFIER', deskArea('/api/admin/verification/x/decide')!, true)).toBe(true)
    expect(deskAllows('VERIFIER', deskArea('/api/admin/users/x/suspend')!, true)).toBe(false)
    expect(deskAllows(null, '', false)).toBe(false)
  })

  it('never lets an unconfirmed address claim a provisioned record', async () => {
    await rawDb.user.create({
      data: {
        workspace: 'LIVE',
        email: 'boss@miyo.example',
        fullName: 'B',
        role: 'ADMIN',
        staffRole: 'OPS_ADMIN',
      },
    })
    const c = new Client()
    await c.call('/sign-up/email', { email: 'boss@miyo.example', password: PASSWORD, name: 'B' })
    const a = await rawDb.authUser.findUniqueOrThrow({ where: { email: 'boss@miyo.example' } })
    expect(await livePersonFor(a)).toBeNull()
    expect(
      (await rawDb.user.findFirstOrThrow({ where: { email: 'boss@miyo.example' } })).authUserId,
    ).toBeNull()
  })
})
