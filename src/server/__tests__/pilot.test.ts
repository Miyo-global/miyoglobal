import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { db, rawDb } from '../db'
import { inWorkspace } from '../workspace'
import { setSetting } from '../settings'
import { storage } from '../adapters/storage'
import { mayRead } from '../media-access'
import {
  issueInvoice,
  recordExternalPayment,
  recordRefund,
  reverseExternalPayment,
} from '../services/pilot-payments'
import { completeErasure, recordRequest } from '../services/privacy'
import { selectTerms } from '@/lib/select-terms'
import type { SessionUser } from '../auth/session'

const live = <T>(fn: () => Promise<T>) => inWorkspace('LIVE', fn)
let n = 0

async function liveCompany() {
  const k = `p${Date.now()}${n++}`
  return live(async () => {
    const owner = await db.user.create({
      data: { email: `${k}@co.example`, fullName: 'Owner', role: 'RECRUITER' },
    })
    const admin = await db.user.create({
      data: { email: `${k}-desk@miyo.example`, fullName: 'Desk', role: 'ADMIN', staffRole: 'FINANCE' },
    })
    const company = await db.company.create({
      data: {
        legalName: `${k} Pvt Ltd`,
        displayName: k,
        slug: k,
        country: 'IN',
        entityType: 'PRIVATE_LIMITED',
        domain: `${k}.example`,
        logoMonogram: 'P',
        members: { create: { userId: owner.id, memberRole: 'OWNER', status: 'ACTIVE' } },
      },
    })
    const role = await db.role.create({
      data: {
        companyId: company.id,
        createdById: owner.id,
        hiringManagerId: owner.id,
        ref: k,
        title: 'Backend engineer',
        roleFamily: 'ENGINEERING',
        seniority: 'MID',
        city: 'Bengaluru',
        country: 'IN',
        workMode: 'HYBRID',
        payMinMinor: 1,
        payMaxMinor: 2,
        payCurrency: 'INR',
        payPeriod: 'YEAR',
      },
    })
    const terms = selectTerms(2_500_000, 'INR', null)
    const order = await db.selectRequest.create({
      data: {
        companyId: company.id,
        roleId: role.id,
        requestedById: owner.id,
        feeMinor: terms.feeMinor,
        feeCurrency: 'INR',
        status: 'AWAITING_PAYMENT',
        terms,
        approvedAt: new Date(Date.now() - 3600_000),
      },
    })
    return { owner, admin, company, order, terms }
  })
}

beforeAll(async () => {
  process.env.PILOT_OPERATIONS_ENABLED = 'true'
  await live(async () => {
    await setSetting('seller_legal_name', 'Test seller (not real)')
    await setSetting('seller_bank_details', 'Test bank (not real)')
    await setSetting('seller_details_approved', 'true')
  })
})

beforeEach(() => {
  process.env.PILOT_OPERATIONS_ENABLED = 'true'
})

describe('pilot payments', () => {
  it('runs invoice, receipt and refund once each, and starts the search on payment', async () => {
    const { admin, order, terms } = await liveCompany()
    const inv = await live(() => issueInvoice(admin.id, order.id))
    expect(inv.number).toMatch(/^MIYO-P-IN-\d{4}-\d{4}$/)
    await expect(live(() => issueInvoice(admin.id, order.id))).rejects.toThrow(/open invoice/)

    const ref = `UTR${Date.now()}`
    const pay = { reference: ref, currency: 'INR', amountMinor: terms.totalMinor, receivedOn: new Date() }
    await expect(
      live(() => recordExternalPayment(admin.id, order.id, { ...pay, amountMinor: 1 })),
    ).rejects.toThrow(/match the approved terms/)
    const { id } = await live(() => recordExternalPayment(admin.id, order.id, pay))
    await expect(live(() => recordExternalPayment(admin.id, order.id, pay))).rejects.toThrow()
    const after = await live(() => db.selectRequest.findUniqueOrThrow({ where: { id: order.id } }))
    expect(after.status).toBe('SUBMITTED')
    expect(after.dueAt).not.toBeNull()
    expect((await live(() => db.paymentRequest.findUniqueOrThrow({ where: { id: inv.id } }))).status).toBe(
      'PAID',
    )

    await expect(
      live(() =>
        recordRefund(admin.id, id, { amountMinor: terms.totalMinor + 1, reference: 'R1', reason: 'x' }),
      ),
    ).rejects.toThrow(/at most/)
    await live(() =>
      recordRefund(admin.id, id, { amountMinor: 1000, reference: `RF${ref}`, reason: 'Missed date' }),
    )
    await expect(
      live(() => recordRefund(admin.id, id, { amountMinor: 1000, reference: `RF2${ref}`, reason: 'again' })),
    ).rejects.toThrow(/already recorded/)
    // A refunded receipt cannot also be reversed, and the reverse.
    await expect(live(() => reverseExternalPayment(admin.id, id, { reason: 'mistake' }))).rejects.toThrow(
      /refund/,
    )
  })

  it('reverses a mistaken receipt once, and then refuses a refund on it', async () => {
    const { admin, order, terms } = await liveCompany()
    await live(() => issueInvoice(admin.id, order.id))
    const ref = `REV${Date.now()}`
    const { id } = await live(() =>
      recordExternalPayment(admin.id, order.id, {
        reference: ref,
        currency: 'INR',
        amountMinor: terms.totalMinor,
        receivedOn: new Date(),
      }),
    )
    await live(() => reverseExternalPayment(admin.id, id, { reason: 'Recorded against the wrong order' }))
    await expect(live(() => reverseExternalPayment(admin.id, id, { reason: 'twice' }))).rejects.toThrow()
    await expect(
      live(() => recordRefund(admin.id, id, { amountMinor: 1, reference: `RF${ref}`, reason: 'x' })),
    ).rejects.toThrow(/reversed/)
  })

  it('records nothing in the sample workspace or with the switch off', async () => {
    const { admin, order } = await liveCompany()
    await expect(issueInvoice(admin.id, order.id)).rejects.toThrow(/pilot/)
    process.env.PILOT_OPERATIONS_ENABLED = 'false'
    await expect(live(() => issueInvoice(admin.id, order.id))).rejects.toThrow(/pilot/)
  })

  it('refuses an invoice until seller details are confirmed', async () => {
    const { admin, order } = await liveCompany()
    await live(() => setSetting('seller_details_approved', 'false'))
    try {
      await expect(live(() => issueInvoice(admin.id, order.id))).rejects.toThrow(/Seller/)
    } finally {
      await live(() => setSetting('seller_details_approved', 'true'))
    }
    // The sample desk's settings are separate and unchanged.
    expect(await rawDb.setting.findUnique({ where: { key: 'seller_details_approved' } })).toBeNull()
  })
})

describe('private media and erasure', () => {
  it('checks the right to a file on every request and erases a verified person', async () => {
    const { owner, order } = await liveCompany()
    const other = await liveCompany()
    const k = `c${Date.now()}`
    const cand = await live(() =>
      db.user.create({ data: { email: `${k}@person.example`, fullName: 'Kiran', role: 'CANDIDATE' } }),
    )
    const p = await live(() =>
      db.candidateProfile.create({
        data: { userId: cand.id, firstName: 'Kiran', lastName: 'Shah', visibility: 'PAUSED' },
      }),
    )
    const key = `resumes/${p.id}/1.pdf`
    await storage.putObject(key, Buffer.from('%PDF-1.4 test'), 'application/pdf')
    const as = (u: { id: string; role: string }) => ({ ...u, workspace: 'LIVE' }) as unknown as SessionUser
    const photo = `photos/${p.id}/1.jpg`

    expect(await live(() => mayRead(as(cand), key, false))).toBe(true)
    expect(await live(() => mayRead(as(owner), key, false))).toBe(false)
    expect(await live(() => mayRead(null, photo, true))).toBe(false)
    // A company sees media only while it holds a live permission; withdrawal ends it at once.
    expect(await live(() => mayRead(as(owner), photo, false))).toBe(false)
    const perm = await live(() =>
      db.selectPermission.create({
        data: {
          requestId: order.id,
          roleId: order.roleId,
          companyId: order.companyId,
          candidateId: p.id,
          briefVersion: 1,
          kind: 'SHOW',
          status: 'GRANTED',
          expiresAt: new Date(Date.now() + 86400_000),
        },
      }),
    )
    expect(await live(() => mayRead(as(owner), photo, false))).toBe(true)
    expect(await live(() => mayRead(as(other.owner), photo, false))).toBe(false)
    await live(() => db.selectPermission.update({ where: { id: perm.id }, data: { status: 'REVOKED' } }))
    expect(await live(() => mayRead(as(owner), photo, false))).toBe(false)
    // Staff: only roles that cover the file, and never across workspaces.
    const staff = (staffRole: string, workspace = 'LIVE') =>
      ({ id: 'x', role: 'ADMIN', staffRole, workspace }) as unknown as SessionUser
    expect(await live(() => mayRead(staff('FINANCE'), key, false))).toBe(true)
    expect(await live(() => mayRead(staff('VERIFIER'), key, false))).toBe(false)
    expect(await mayRead(staff('', 'DEMO'), key, false)).toBe(false)
    // The sample workspace never finds the file's owner.
    expect(await mayRead(as(owner), photo, false)).toBe(false)

    await live(() => db.candidateProfile.update({ where: { id: p.id }, data: { resumeKey: key } }))
    const req = (await live(() => recordRequest(cand.id, 'ERASURE')))!
    expect(await recordRequest(cand.id, 'ERASURE')).toBeNull()
    await live(() => completeErasure(req.id, owner.id))
    const gone = await rawDb.user.findUniqueOrThrow({ where: { id: cand.id }, include: { candidate: true } })
    expect(gone.email).toMatch(/@erased\.invalid$/)
    expect(gone.candidate).toMatchObject({ firstName: 'Erased', phone: null, resumeKey: null })
    expect(await storage.exists(key)).toBe(false)
  })
})
