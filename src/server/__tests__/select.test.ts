import { beforeEach, describe, expect, it } from 'vitest'
import { db, rawDb } from '../db'
import { seed } from '../seed'
import { requireRecruiter, type RecruiterCtx } from '../services/company'
import { confirmCheckout, createCheckout, fulfil } from '../services/billing'
import { setSetting } from '../settings'
import {
  companySwipe,
  undoSwipe,
  buildDeck,
  candidateSwipe,
  requestMatch,
  respondToMatch,
  DEFAULT_FILTERS,
} from '../services/matching'
import { identityShared, matchName } from '../serializers/candidate'
import { closeRole } from '../services/roles'
import { deleteAccount } from '../services/profile'
import { unlockBalance } from '../services/ledger'
import {
  addEntry,
  answerPermission,
  askPermission,
  assignToMe,
  cancelSelect,
  closeSelect,
  createSelectRequest,
  currentTerms,
  decideEntry,
  deskQueue,
  publishShortlist,
  recordExternalPayment,
  recordPermission,
  removeEntry,
  saveDraft,
  shortlistFor,
  sweepSelect,
  updateEntry,
  type Brief,
} from '../services/select'

const uid = async (k: string) => (await rawDb.user.findUniqueOrThrow({ where: { seedKey: k } })).id
const pid = async (k: string) =>
  (await rawDb.candidateProfile.findFirstOrThrow({ where: { user: { seedKey: k } } })).id
const rid = async (ref: string) => (await rawDb.role.findUniqueOrThrow({ where: { ref } })).id
const ctxOf = async (k: string): Promise<RecruiterCtx> => requireRecruiter(await uid(k))
const CARD = { method: 'CARD' as const, card: { number: '4242424242424242' } }
const BRIEF: Brief = {
  mustHaves: ['SQL every day', 'Builds dashboards', 'Explains numbers plainly'],
  dealBreakers: '',
  idealBackground: '',
  interviewAvailability: ['Mon 10:00'],
  hiringManagerNotes: '',
}

beforeEach(async () => {
  process.env.DEMO_LOGIN_ENABLED = 'true'
  delete process.env.PILOT_OPERATIONS_ENABLED
  await seed(rawDb, { quiet: true })
}, 30_000)

async function order(ref = 'MG-0103', who = 'rec-kavya') {
  const ctx = await ctxOf(who)
  const { totalMinor } = await currentTerms(ctx)
  return createSelectRequest(ctx, await uid(who), await rid(ref), BRIEF, {
    approved: true,
    quotedTotalMinor: totalMinor,
  })
}
const sessionOf = (url: string) => url.split('/').at(-1)!

async function paidOrder() {
  const ctx = await ctxOf('rec-kavya')
  const o = await order()
  await confirmCheckout(ctx, await uid('rec-kavya'), sessionOf(o.url), CARD)
  await assignToMe(await uid('admin-divya'), o.id)
  return { ctx, id: o.id }
}

async function complete(id: string, entryId: string) {
  await updateEntry(id, entryId, {
    whyPicked: 'Owns weekly reporting and can show the decisions it led to.',
    strengths: ['Clear reporting'],
    worthAsking: ['How large are the tables you work with?'],
    evidence: BRIEF.mustHaves.map((criterion) => ({ criterion, evidence: 'Showed an example on the call.' })),
    availability: 'Free weekday mornings. 30 days notice.',
  })
}

async function ready(keys = ['cand-ananya', 'cand-vikram', 'cand-karthik'], introduce = keys) {
  const { ctx, id } = await paidOrder()
  const divya = await uid('admin-divya')
  for (const k of keys) {
    const e = await addEntry(divya, id, await pid(k))
    await complete(id, e.id)
    for (const kind of ['SHORTLIST', 'INTRODUCTION'] as const)
      if (kind === 'SHORTLIST' || introduce.includes(k))
        await recordPermission(divya, id, e.id, { kind, granted: true, evidenceRef: 'Call note 14 Dec' })
  }
  await publishShortlist(divya, id)
  return { ctx, id, divya }
}
const entryOf = (id: string, candidateId: string) =>
  rawDb.selectCandidate.findFirstOrThrow({ where: { requestId: id, candidateId } })

describe('brief and order', () => {
  it('saves a draft without ordering anything, for a hiring manager too', async () => {
    const ctx = await ctxOf('rec-arjun')
    const roleId = await rid('MG-0103')
    await saveDraft(ctx, await uid('rec-arjun'), roleId, { ...BRIEF, mustHaves: ['One so far'] })
    expect(await rawDb.selectRequest.count({ where: { roleId } })).toBe(0)
    await expect(
      createSelectRequest(ctx, await uid('rec-arjun'), roleId, BRIEF, {
        approved: true,
        quotedTotalMinor: 0,
      }),
    ).rejects.toMatchObject({ code: 'NOT_BILLING_ADMIN' })
  })

  it('refuses an unverified company, a closed role, a thin brief, no approval and an old price', async () => {
    const roleId = await rid('MG-0103')
    const kavya = await uid('rec-kavya')
    const ctx = await ctxOf('rec-kavya')
    const { totalMinor } = await currentTerms(ctx)
    const ok = { approved: true, quotedTotalMinor: totalMinor }
    await expect(
      createSelectRequest(await ctxOf('rec-rahul'), await uid('rec-rahul'), await rid('MG-0109'), BRIEF, ok),
    ).rejects.toMatchObject({ code: 'COMPANY_NOT_VERIFIED' })
    await expect(
      createSelectRequest(ctx, kavya, roleId, { ...BRIEF, mustHaves: ['a', 'b'] }, ok),
    ).rejects.toMatchObject({ code: 'VALIDATION' })
    await expect(
      createSelectRequest(ctx, kavya, roleId, BRIEF, { ...ok, approved: false }),
    ).rejects.toMatchObject({ code: 'VALIDATION' })
    await setSetting('select_fee_inr', '2600000')
    await expect(createSelectRequest(ctx, kavya, roleId, BRIEF, ok)).rejects.toMatchObject({
      code: 'PRICE_CHANGED',
    })
    await rawDb.role.update({ where: { id: roleId }, data: { status: 'CLOSED' } })
    await expect(createSelectRequest(ctx, kavya, roleId, BRIEF, ok)).rejects.toMatchObject({
      code: 'ROLE_NOT_OPEN',
    })
  })

  it('makes one order when two people press the button together', async () => {
    const r = await Promise.allSettled([order(), order(), order()])
    expect(r.filter((x) => x.status === 'fulfilled').length).toBeGreaterThanOrEqual(1)
    expect(await rawDb.selectRequest.count({ where: { roleId: await rid('MG-0103') } })).toBe(1)
  })

  it('starts seven days from payment, quotes AED with VAT, and takes one payment only', async () => {
    const ctx = await ctxOf('rec-kavya')
    const kavya = await uid('rec-kavya')
    const o = await order()
    const before = await rawDb.selectRequest.findUniqueOrThrow({ where: { id: o.id } })
    expect([before.status, before.dueAt, before.kickoffAt]).toEqual(['AWAITING_PAYMENT', null, null])
    const second = await createCheckout(ctx, kavya, { purpose: 'SELECT_FEE', selectRequestId: o.id })
    await confirmCheckout(ctx, kavya, sessionOf(o.url), CARD)
    const paid = await rawDb.selectRequest.findUniqueOrThrow({ where: { id: o.id } })
    expect(paid.status).toBe('SUBMITTED')
    expect(paid.dueAt!.getTime() - paid.kickoffAt!.getTime()).toBe(7 * 864e5)
    await expect(confirmCheckout(ctx, kavya, second.id, CARD)).rejects.toMatchObject({
      code: 'CHECKOUT_EXPIRED',
    })
    const late = await rawDb.payment.create({
      data: {
        companyId: ctx.company.id,
        checkoutSessionId: second.id,
        purpose: 'SELECT_FEE',
        amountMinor: paid.feeMinor,
        taxMinor: 0,
        totalMinor: paid.feeMinor,
        currency: 'INR',
        method: 'CARD',
        status: 'SUCCEEDED',
        providerRef: 'late',
      },
    })
    expect(await fulfil(late.id)).toBeNull()
    expect((await rawDb.payment.findUniqueOrThrow({ where: { id: late.id } })).status).toBe('REFUNDED')
    expect((await rawDb.selectRequest.findUniqueOrThrow({ where: { id: o.id } })).paymentId).toBe(
      paid.paymentId,
    )
    const aed = await currentTerms(await ctxOf('rec-omar'))
    expect([aed.currency, aed.feeMinor, aed.taxMinor]).toEqual(['AED', 109900, 5495])
  })

  it('a changed brief gets a new version and retires the old checkout page', async () => {
    const ctx = await ctxOf('rec-kavya')
    const kavya = await uid('rec-kavya')
    const first = await order()
    const { totalMinor } = await currentTerms(ctx)
    const again = await createSelectRequest(
      ctx,
      kavya,
      await rid('MG-0103'),
      { ...BRIEF, dealBreakers: 'No remote' },
      { approved: true, quotedTotalMinor: totalMinor },
    )
    expect(again.id).toBe(first.id)
    expect((await rawDb.selectRequest.findUniqueOrThrow({ where: { id: first.id } })).briefVersion).toBe(2)
    await expect(confirmCheckout(ctx, kavya, sessionOf(first.url), CARD)).rejects.toMatchObject({
      code: 'CHECKOUT_EXPIRED',
    })
  })

  it('cancels with a refund before work starts and not after', async () => {
    const ctx = await ctxOf('rec-kavya')
    const kavya = await uid('rec-kavya')
    const o = await order()
    await confirmCheckout(ctx, kavya, sessionOf(o.url), CARD)
    await cancelSelect(ctx, kavya, o.id)
    const r = await rawDb.selectRequest.findUniqueOrThrow({ where: { id: o.id } })
    expect(r.status).toBe('CANCELLED')
    expect((await rawDb.payment.findUniqueOrThrow({ where: { id: r.paymentId! } })).status).toBe('REFUNDED')
    // Claimed by the desk but still empty: the promised full refund holds. One person added: it does not.
    const b = await paidOrder()
    expect((await cancelSelect(b.ctx, kavya, b.id)).status).toBe('CANCELLED')
    const c = await paidOrder()
    await addEntry(await uid('admin-divya'), c.id, await pid('cand-ananya'))
    await expect(cancelSelect(c.ctx, kavya, c.id)).rejects.toMatchObject({ code: 'CONFLICT' })
  })

  it('closing the role refunds an order nobody was added to, and waits for the desk otherwise', async () => {
    const kavya = await uid('rec-kavya')
    const roleId = await rid('MG-0103')
    const a = await paidOrder()
    await expect(
      closeRole(await ctxOf('rec-arjun'), await uid('rec-arjun'), roleId, 'On hold'),
    ).rejects.toMatchObject({
      code: 'NOT_BILLING_ADMIN',
    })
    const e = await addEntry(await uid('admin-divya'), a.id, await pid('cand-ananya'))
    await expect(closeRole(a.ctx, kavya, roleId, 'On hold')).rejects.toMatchObject({ code: 'CONFLICT' })
    expect((await rawDb.role.findUniqueOrThrow({ where: { id: roleId } })).status).toBe('OPEN')
    await removeEntry(a.id, e.id)
    await closeRole(a.ctx, kavya, roleId, 'On hold')
    const r = await rawDb.selectRequest.findUniqueOrThrow({ where: { id: a.id } })
    expect(r.status).toBe('CANCELLED')
    expect((await rawDb.payment.findUniqueOrThrow({ where: { id: r.paymentId! } })).status).toBe('REFUNDED')
  })

  it('keeps real receipts out of the sample workspace', async () => {
    const o = await order()
    const v = { reference: 'NEFT-001', currency: 'INR', amountMinor: 2950000, receivedOn: new Date() }
    process.env.PILOT_OPERATIONS_ENABLED = 'true'
    const divya = await uid('admin-divya')
    await expect(recordExternalPayment(divya, o.id, v)).rejects.toMatchObject({ code: 'PILOT_CLOSED' })
    process.env.DEMO_LOGIN_ENABLED = 'false'
    await expect(recordExternalPayment(divya, o.id, { ...v, amountMinor: 1 })).rejects.toMatchObject({
      code: 'VALIDATION',
    })
    await recordExternalPayment(divya, o.id, v)
    await expect(recordExternalPayment(divya, o.id, v)).rejects.toMatchObject({ code: 'CONFLICT' })
    expect(await rawDb.payment.count({ where: { purpose: 'SELECT_FEE', providerRef: 'NEFT-001' } })).toBe(0)
  })
})

describe('desk: evidence and permission before delivery', () => {
  it('publishes 3 to 5 complete people once, never 2 or 6', async () => {
    const { id } = await paidOrder()
    const divya = await uid('admin-divya')
    const keys = ['cand-ananya', 'cand-vikram', 'cand-karthik', 'cand-harini', 'cand-zoya', 'cand-deepika']
    const add = async (k: string) => {
      const e = await addEntry(divya, id, await pid(k))
      return e.id
    }
    const a = await add(keys[0])
    await add(keys[1])
    await expect(publishShortlist(divya, id)).rejects.toThrow(
      'A shortlist needs 3 to 5 candidates. This one has 2.',
    )
    await add(keys[2])
    await expect(publishShortlist(divya, id)).rejects.toMatchObject({ code: 'PERMISSION_NEEDED' })
    for (const e of await rawDb.selectCandidate.findMany({ where: { requestId: id } }))
      await recordPermission(divya, id, e.id, {
        kind: 'SHORTLIST',
        granted: true,
        evidenceRef: 'Call note 1',
      })
    await expect(publishShortlist(divya, id)).rejects.toThrow(/still needs why we picked them, one strength/)
    for (const e of await rawDb.selectCandidate.findMany({ where: { requestId: id } }))
      await complete(id, e.id)
    await updateEntry(id, a, { evidence: [{ criterion: BRIEF.mustHaves[0], evidence: 'Only one of three' }] })
    await expect(publishShortlist(divya, id)).rejects.toThrow(/evidence for each must-have/)
    await complete(id, a)
    await add(keys[3])
    await add(keys[4])
    await expect(add(keys[5])).rejects.toThrow('at most 5')
    for (const k of [keys[3], keys[4]]) await removeEntry(id, (await entryOf(id, await pid(k))).id)
    const both = await Promise.all([publishShortlist(divya, id), publishShortlist(divya, id)])
    expect(both.map((x) => x.published).sort()).toEqual([0, 3])
    const kavya = await uid('rec-kavya')
    expect(
      await rawDb.notification.count({ where: { userId: kavya, dedupeKey: `select-ready:${id}:${kavya}` } }),
    ).toBe(1)
    expect(await rawDb.event.count({ where: { id: `select_shortlist_published:${id}` } })).toBe(1)
    await expect(updateEntry(id, a, { whyPicked: 'changed' })).rejects.toMatchObject({ code: 'CONFLICT' })
  }, 30_000)

  it('refuses stale permission, a blocked or unverified employer, and a second person rank clash', async () => {
    const { id, ctx } = await paidOrder()
    const divya = await uid('admin-divya')
    const keys = ['cand-ananya', 'cand-vikram', 'cand-karthik']
    for (const k of keys) {
      const e = await addEntry(divya, id, await pid(k))
      await complete(id, e.id)
      await recordPermission(divya, id, e.id, {
        kind: 'SHORTLIST',
        granted: true,
        evidenceRef: 'Call note 1',
      })
    }
    await updateEntry(id, (await entryOf(id, await pid(keys[2]))).id, { rank: 1 })
    const ranks = await rawDb.selectCandidate.findMany({ where: { requestId: id }, orderBy: { rank: 'asc' } })
    expect(ranks.map((r) => r.rank)).toEqual([1, 2, 3])
    const where = { requestId: id, candidateId: await pid(keys[0]) }
    await rawDb.selectPermission.updateMany({ where, data: { expiresAt: new Date(Date.now() - 1000) } })
    await expect(publishShortlist(divya, id)).rejects.toThrow(/permission has run out/)
    await rawDb.selectPermission.updateMany({
      where,
      data: { expiresAt: new Date(Date.now() + 864e5), briefVersion: 9 },
    })
    await expect(publishShortlist(divya, id)).rejects.toThrow(/brief changed/)
    await rawDb.selectPermission.updateMany({ where, data: { briefVersion: 1 } })
    await rawDb.blockedCompany.create({
      data: { candidateId: await pid(keys[1]), companyId: ctx.company.id },
    })
    await expect(publishShortlist(divya, id)).rejects.toThrow(/blocked this company/)
    await rawDb.blockedCompany.deleteMany()
    await rawDb.company.update({ where: { id: ctx.company.id }, data: { verificationStatus: 'REJECTED' } })
    await expect(publishShortlist(divya, id)).rejects.toMatchObject({ code: 'COMPANY_NOT_VERIFIED' })
  })

  it('the desk cannot overrule a no, and needs a reference for a yes', async () => {
    const { id } = await paidOrder()
    const divya = await uid('admin-divya')
    const e = await addEntry(divya, id, await pid('cand-ananya'))
    await expect(
      recordPermission(divya, id, e.id, { kind: 'SHORTLIST', granted: true, evidenceRef: '' }),
    ).rejects.toMatchObject({ code: 'NOTE_REQUIRED' })
    await expect(
      recordPermission(divya, id, e.id, { kind: 'INTRODUCTION', granted: true, evidenceRef: 'Call note 1' }),
    ).rejects.toMatchObject({ code: 'PERMISSION_NEEDED' })
    await askPermission(divya, id, e.id)
    const asked = await rawDb.selectPermission.findFirstOrThrow({
      where: { requestId: id, kind: 'SHORTLIST' },
    })
    await expect(
      answerPermission(await uid('cand-priya'), await pid('cand-priya'), asked.id, 'GRANT'),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' })
    await answerPermission(await uid('cand-ananya'), await pid('cand-ananya'), asked.id, 'DECLINE')
    await expect(
      recordPermission(divya, id, e.id, { kind: 'SHORTLIST', granted: true, evidenceRef: 'Call note 2' }),
    ).rejects.toMatchObject({ code: 'CONFLICT' })
    await expect(askPermission(divya, id, e.id)).rejects.toMatchObject({ code: 'CONFLICT' })
  })
})

describe('shortlist, decisions and withdrawal', () => {
  it('shows first name and initial, keeps private fields out, and hides it from another company', async () => {
    const { ctx, id } = await ready()
    const { items } = await shortlistFor(ctx.company.id, id)
    expect(items.map((i) => (i.available ? i.candidate.displayName : null))).toEqual([
      'Ananya R.',
      'Vikram T.',
      'Karthik S.',
    ])
    const raw = JSON.stringify(items)
    for (const k of ['cand-ananya', 'cand-vikram', 'cand-karthik']) {
      const c = await rawDb.candidateProfile.findFirstOrThrow({
        where: { user: { seedKey: k } },
        include: { user: true, experiences: true },
      })
      for (const secret of [
        c.user.email,
        c.phone,
        c.linkedinUrl,
        c.resumeKey,
        c.lastName,
        ...c.experiences.map((x) => x.org),
      ])
        expect(raw).not.toContain(secret)
    }
    await expect(shortlistFor((await ctxOf('rec-omar')).company.id, id)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    })
  })

  it('interview with permission opens one match, costs no unlock and survives a retry', async () => {
    const { ctx, id } = await ready()
    const kavya = await uid('rec-kavya')
    const e = await entryOf(id, await pid('cand-ananya'))
    const before = (await unlockBalance(ctx.company.id)).total
    const r = await Promise.all([1, 2, 3].map(() => decideEntry(ctx, kavya, e.id, 'INTERVIEW')))
    expect(new Set(r.map((x) => x.matchId)).size).toBe(1)
    const m = await rawDb.match.findUniqueOrThrow({ where: { id: r[0].matchId! }, include: { events: true } })
    expect([m.status, m.source, m.events.length]).toEqual(['ACTIVE', 'SELECT', 1])
    expect((await unlockBalance(ctx.company.id)).total).toBe(before)
    expect(await rawDb.notification.count({ where: { dedupeKey: `select-interview:${e.id}` } })).toBe(1)
    const item = (await shortlistFor(ctx.company.id, id)).items[0]
    expect(item.available && item.match?.state).toBe('ACCEPTED')
    await expect(decideEntry(ctx, kavya, e.id, 'PASS', 'Changed my mind')).rejects.toMatchObject({
      code: 'CONFLICT',
    })
    await expect(
      decideEntry(await ctxOf('rec-omar'), await uid('rec-omar'), e.id, 'INTERVIEW'),
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
    })
  })

  it('without introduction permission the candidate is asked first and stays private', async () => {
    const { ctx, id } = await ready(undefined, [])
    const ananya = await pid('cand-ananya')
    const e = await entryOf(id, ananya)
    const { matchId } = await decideEntry(ctx, await uid('rec-kavya'), e.id, 'INTERVIEW')
    const m = await rawDb.match.findUniqueOrThrow({ where: { id: matchId! } })
    expect([m.status, m.acceptedAt, m.unlockLedgerId]).toEqual(['REQUESTED', null, null])
    const item = (await shortlistFor(ctx.company.id, id)).items[0]
    expect(item.available && item.match?.state).toBe('ASKED')
    await respondToMatch(await uid('cand-ananya'), ananya, matchId!, 'ACCEPT')
    expect((await rawDb.match.findUniqueOrThrow({ where: { id: matchId! } })).status).toBe('ACTIVE')
  })

  it('a withdrawal empties the slot, ends the match and lets the desk publish a replacement', async () => {
    const { ctx, id, divya } = await ready()
    const kavya = await uid('rec-kavya')
    const vikram = await pid('cand-vikram')
    const e = await entryOf(id, vikram)
    const { matchId } = await decideEntry(ctx, kavya, e.id, 'INTERVIEW')
    await expect(addEntry(divya, id, await pid('cand-harini'))).rejects.toMatchObject({ code: 'CONFLICT' })
    const p = await rawDb.selectPermission.findFirstOrThrow({
      where: { requestId: id, candidateId: vikram, kind: 'SHORTLIST' },
    })
    await answerPermission(await uid('cand-vikram'), vikram, p.id, 'WITHDRAW')
    const slot = (await shortlistFor(ctx.company.id, id)).items[1]
    expect(slot).toEqual({ id: e.id, rank: 2, available: false, decision: 'INTERVIEW' })
    const m = await rawDb.match.findUniqueOrThrow({ where: { id: matchId! } })
    expect([m.status, m.closedReason]).toEqual(['CLOSED', 'CANDIDATE_WITHDREW'])
    expect((await deskQueue()).rows.find((q) => q.r.id === id)?.next.text).toBe('Replace 1 who dropped out')

    const n = await addEntry(divya, id, await pid('cand-harini'))
    expect((await shortlistFor(ctx.company.id, id)).items).toHaveLength(3)
    await complete(id, n.id)
    await recordPermission(divya, id, n.id, { kind: 'SHORTLIST', granted: true, evidenceRef: 'Call note 3' })
    expect((await publishShortlist(divya, id)).published).toBe(1)
    expect((await shortlistFor(ctx.company.id, id)).items).toHaveLength(4)

    await closeSelect(divya, id, 'NO_HIRE', false)
    expect((await shortlistFor(ctx.company.id, id)).items[1].available).toBe(false)
    await expect(closeSelect(divya, id, 'NO_HIRE', true)).rejects.toMatchObject({ code: 'CONFLICT' })
  })

  it('a withdrawal after the company closed the conversation still closes the contact details', async () => {
    const { ctx, id } = await ready()
    const ananya = await pid('cand-ananya')
    const { matchId } = await decideEntry(
      ctx,
      await uid('rec-kavya'),
      (await entryOf(id, ananya)).id,
      'INTERVIEW',
    )
    await rawDb.match.update({
      where: { id: matchId! },
      data: { status: 'CLOSED', closedReason: 'ROLE_CLOSED' },
    })
    const read = () =>
      rawDb.match.findUniqueOrThrow({ where: { id: matchId! }, include: { candidate: true } })
    expect(matchName(await read())).toBe('Ananya Rao')
    const p = await rawDb.selectPermission.findFirstOrThrow({
      where: { requestId: id, candidateId: ananya, kind: 'INTRODUCTION' },
    })
    await answerPermission(await uid('cand-ananya'), ananya, p.id, 'WITHDRAW')
    expect(identityShared(await read())).toBe(false)
    expect(matchName(await read())).toBe('Ananya R.')
  })

  it('closing an account closes contact details and leaves every shortlist', async () => {
    const { ctx, id } = await ready()
    const ananya = await pid('cand-ananya')
    const { matchId } = await decideEntry(
      ctx,
      await uid('rec-kavya'),
      (await entryOf(id, ananya)).id,
      'INTERVIEW',
    )
    await deleteAccount(await uid('cand-ananya'))
    expect(identityShared(await rawDb.match.findUniqueOrThrow({ where: { id: matchId! } }))).toBe(false)
    expect((await shortlistFor(ctx.company.id, id)).items[0].available).toBe(false)
  })

  it('permission that runs out after publication can be asked for again', async () => {
    const { ctx, id, divya } = await ready()
    const ananya = await pid('cand-ananya')
    await rawDb.selectPermission.updateMany({
      where: { requestId: id, candidateId: ananya },
      data: { expiresAt: new Date(Date.now() - 1000) },
    })
    expect((await shortlistFor(ctx.company.id, id)).items[0].available).toBe(false)
    expect((await askPermission(divya, id, (await entryOf(id, ananya)).id)).asked).toBe(2)
    const p = await rawDb.selectPermission.findFirstOrThrow({
      where: { requestId: id, candidateId: ananya, kind: 'SHORTLIST' },
    })
    await answerPermission(await uid('cand-ananya'), ananya, p.id, 'GRANT')
    expect((await shortlistFor(ctx.company.id, id)).items[0].available).toBe(true)
  })

  it('someone who says no to the interview is owed a replacement, once', async () => {
    const { ctx, id, divya } = await ready(undefined, [])
    const ananya = await pid('cand-ananya')
    const { matchId } = await decideEntry(
      ctx,
      await uid('rec-kavya'),
      (await entryOf(id, ananya)).id,
      'INTERVIEW',
    )
    await respondToMatch(await uid('cand-ananya'), ananya, matchId!, 'DECLINE')
    expect((await shortlistFor(ctx.company.id, id)).owed).toBe(1)
    const n = await addEntry(divya, id, await pid('cand-harini'))
    await complete(id, n.id)
    await recordPermission(divya, id, n.id, { kind: 'SHORTLIST', granted: true, evidenceRef: 'Call note 3' })
    await publishShortlist(divya, id)
    expect((await shortlistFor(ctx.company.id, id)).owed).toBe(0)
    await expect(addEntry(divya, id, await pid('cand-zoya'))).rejects.toMatchObject({ code: 'CONFLICT' })
  })

  it('does not publish someone the company already asked from the deck', async () => {
    const { ctx, id } = await paidOrder()
    const divya = await uid('admin-divya')
    for (const k of ['cand-ananya', 'cand-vikram', 'cand-karthik']) {
      const e = await addEntry(divya, id, await pid(k))
      await complete(id, e.id)
      await recordPermission(divya, id, e.id, {
        kind: 'SHORTLIST',
        granted: true,
        evidenceRef: 'Call note 1',
      })
    }
    await requestMatch(ctx, await uid('rec-kavya'), await rid('MG-0103'), await pid('cand-karthik'))
    await expect(publishShortlist(divya, id)).rejects.toMatchObject({ code: 'ALREADY_IN_MATCH' })
  })

  it('a pause or a suspension hides the card at once', async () => {
    const { ctx, id } = await ready()
    await rawDb.candidateProfile.update({
      where: { id: await pid('cand-ananya') },
      data: { visibility: 'PAUSED' },
    })
    await rawDb.user.update({ where: { seedKey: 'cand-karthik' }, data: { status: 'SUSPENDED' } })
    const { items } = await shortlistFor(ctx.company.id, id)
    expect(items.map((i) => i.available)).toEqual([false, true, false])
    const e = await entryOf(id, await pid('cand-ananya'))
    await expect(decideEntry(ctx, await uid('rec-kavya'), e.id, 'INTERVIEW')).rejects.toMatchObject({
      code: 'CANDIDATE_UNAVAILABLE',
    })
  })

  it('auto-close waits for live matches and never calls a hire a no-hire', async () => {
    const { ctx, id } = await ready()
    const e = await entryOf(id, await pid('cand-ananya'))
    const { matchId } = await decideEntry(ctx, await uid('rec-kavya'), e.id, 'INTERVIEW')
    await rawDb.selectRequest.update({
      where: { id },
      data: { shortlistSharedAt: new Date(Date.now() - 31 * 864e5) },
    })
    await sweepSelect()
    expect((await rawDb.selectRequest.findUniqueOrThrow({ where: { id } })).status).toBe('SHORTLIST_READY')
    await rawDb.match.update({ where: { id: matchId! }, data: { status: 'HIRED' } })
    await expect(closeSelect(await uid('admin-divya'), id, 'NO_HIRE', false)).rejects.toMatchObject({
      code: 'CONFLICT',
    })
    // Last activity was today, so thirty days after delivery is not yet thirty quiet days.
    await sweepSelect()
    expect((await rawDb.selectRequest.findUniqueOrThrow({ where: { id } })).status).toBe('SHORTLIST_READY')
    const old = new Date(Date.now() - 31 * 864e5)
    await rawDb.selectCandidate.updateMany({ where: { requestId: id }, data: { publishedAt: old } })
    await rawDb.selectCandidate.updateMany({ where: { id: e.id }, data: { decidedAt: old } })
    await sweepSelect()
    const r = await rawDb.selectRequest.findUniqueOrThrow({ where: { id } })
    expect([r.status, r.outcome]).toEqual(['CLOSED', 'HIRED'])
  })
})

describe('undo', () => {
  it('reverses the person on screen, not whoever was decided on last', async () => {
    const ctx = await ctxOf('rec-kavya')
    const kavya = await uid('rec-kavya')
    const roleId = await rid('MG-0103')
    const [a, b] = [await pid('cand-ananya'), await pid('cand-vikram')]
    await companySwipe(ctx, kavya, roleId, a, 'PASS')
    await companySwipe(ctx, kavya, roleId, b, 'SHORTLIST')
    await undoSwipe(ctx, kavya, roleId, a)
    const left = await rawDb.swipe.findMany({
      where: { side: 'COMPANY', roleId, candidateId: { in: [a, b] } },
    })
    expect(left.map((x) => [x.candidateId, x.action])).toEqual([[b, 'SHORTLIST']])
    await expect(undoSwipe(ctx, kavya, roleId, a)).rejects.toMatchObject({ code: 'CONFLICT' })
  })
})

describe('self-service deck: interest is not permission', () => {
  it('opens a chat at once only when the candidate agreed for that role', async () => {
    const ctx = await ctxOf('rec-kavya')
    const kavya = await uid('rec-kavya')
    const roleId = await rid('MG-0102')
    const vikramRole = await rid('MG-0103')
    const zoya = await pid('cand-zoya')
    await candidateSwipe(await uid('cand-zoya'), zoya, vikramRole, 'INTERESTED')
    const asked = await requestMatch(ctx, kavya, vikramRole, zoya)
    expect(asked.instant).toBe(false)
    const deepika = await pid('cand-deepika')
    await candidateSwipe(await uid('cand-deepika'), deepika, roleId, 'INTERESTED', true)
    const deck = await buildDeck(ctx, roleId, {
      ...DEFAULT_FILTERS,
      bands: ['IN_BAND', 'STRETCH', 'OUT_OF_BAND'],
    })
    expect(deck.cards.find((c) => c.candidateId === deepika)).toMatchObject({
      interested: true,
      sharesNow: true,
    })
    expect((await requestMatch(ctx, kavya, roleId, deepika)).instant).toBe(true)
  })

  it('a paused profile cannot be requested', async () => {
    const ctx = await ctxOf('rec-kavya')
    const arnav = await pid('cand-arnav')
    await rawDb.candidateProfile.update({ where: { id: arnav }, data: { visibility: 'PAUSED' } })
    await expect(
      requestMatch(ctx, await uid('rec-kavya'), await rid('MG-0101'), arnav),
    ).rejects.toMatchObject({ code: 'CANDIDATE_UNAVAILABLE' })
    expect(
      await db.unlockLedger.count({
        where: {
          reason: 'MATCH_REQUEST',
          companyId: ctx.company.id,
          createdAt: { gt: new Date(Date.now() - 5000) },
        },
      }),
    ).toBe(0)
  })
})
