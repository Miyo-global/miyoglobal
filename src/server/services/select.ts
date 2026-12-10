import { db, json } from '../db'
import { now, addHours } from '../clock'
import { track } from '../events'
import { audit } from '../audit'
import { getSetting, inrPerAed } from '../settings'
import { notifier, notifyMany } from '../adapters/notifications'
import { CANDIDATE_INCLUDE } from '../serializers/candidate'
import { createCheckout, refundPayment } from './billing'
import { memberUserIds, type RecruiterCtx } from './company'
import { fitCandidate, fitRole, ROLE_INCLUDE, countryCompatible } from './matching'
import { fitScore } from '@/lib/fit'
import { fail } from '@/lib/errors'
import { formatDate } from '@/lib/dates'

export type Brief = {
  mustHaves: string[]
  dealBreakers: string
  idealBackground: string
  interviewAvailability: string[]
  hiringManagerNotes: string
}

export async function selectFee(currency: string) {
  return Number(await getSetting(currency === 'INR' ? 'select_fee_inr' : 'select_fee_aed'))
}

export async function sweepSelect() {
  const t = await now()
  await db.selectRequest.updateMany({
    where: { status: 'SHORTLIST_READY', shortlistSharedAt: { lt: addHours(t, -30 * 24) } },
    data: { status: 'CLOSED', outcome: 'NO_HIRE', closedAt: t },
  })
}

export async function createSelectRequest(ctx: RecruiterCtx, userId: string, roleId: string, brief: Brief) {
  if (!ctx.canAdminBilling)
    fail('NOT_BILLING_ADMIN', 'Only the company owner or an admin can request MIYO Select.')
  if (ctx.company.verificationStatus !== 'VERIFIED')
    fail('COMPANY_NOT_VERIFIED', 'Verify your company to use MIYO Select.')
  const role = await db.role.findFirst({ where: { id: roleId, companyId: ctx.company.id } })
  if (!role || !['OPEN', 'DRAFT'].includes(role.status))
    return fail('ROLE_NOT_OPEN', 'Pick an open or draft role.')
  const active = await db.selectRequest.findFirst({
    where: { roleId, status: { notIn: ['CLOSED', 'CANCELLED'] } },
  })
  if (active) {
    if (active.status === 'AWAITING_PAYMENT') {
      await db.selectRequest.update({ where: { id: active.id }, data: { brief } })
      const c = await createCheckout(ctx, userId, {
        purpose: 'SELECT_FEE',
        selectRequestId: active.id,
        returnTo: `/r/select/${active.id}`,
      })
      return { id: active.id, url: c.url }
    }
    fail('SELECT_ALREADY_ACTIVE', `${role.title} already has a MIYO Select request.`)
  }
  const fee = await selectFee(ctx.company.billingCurrency)
  const req = await db.selectRequest.create({
    data: {
      companyId: ctx.company.id,
      roleId,
      requestedById: userId,
      status: 'AWAITING_PAYMENT',
      brief,
      feeMinor: fee,
      feeCurrency: ctx.company.billingCurrency,
    },
  })
  await track('select_requested', { roleId }, { userId, companyId: ctx.company.id })
  const c = await createCheckout(ctx, userId, {
    purpose: 'SELECT_FEE',
    selectRequestId: req.id,
    returnTo: `/r/select/${req.id}`,
  })
  return { id: req.id, url: c.url }
}

export async function cancelSelect(ctx: RecruiterCtx, userId: string, id: string) {
  const r = await db.selectRequest.findFirst({
    where: { id, companyId: ctx.company.id },
    include: { entries: true },
  })
  if (!r) return fail('NOT_FOUND', 'Request not found.')
  if (!['AWAITING_PAYMENT', 'SUBMITTED'].includes(r.status) || r.entries.length)
    fail(
      'CONFLICT',
      'The desk has started work, so this request can no longer be cancelled here. Write to the MIYO desk.',
    )
  const t = await now()
  await db.selectRequest.update({
    where: { id },
    data: { status: 'CANCELLED', outcome: 'CANCELLED', closedAt: t },
  })
  if (r.paymentId) {
    const desk = await db.user.findFirst({ where: { role: 'ADMIN' } })
    if (desk) await refundPayment(desk.id, r.paymentId, 'Cancelled by the company before work started')
  }
  await track(
    'select_closed',
    { outcome: 'CANCELLED', refunded: !!r.paymentId },
    { userId, companyId: ctx.company.id },
  )
  return { status: 'CANCELLED' }
}

export async function decideEntry(
  ctx: RecruiterCtx,
  userId: string,
  entryId: string,
  decision: 'INTERVIEW' | 'PASS',
  reason?: string,
) {
  const e = await db.selectCandidate.findFirst({
    where: { id: entryId, request: { companyId: ctx.company.id } },
    include: { request: { include: { role: true } }, candidate: true },
  })
  if (!e) return fail('NOT_FOUND', 'Candidate not found.')
  if (e.request.status !== 'SHORTLIST_READY') fail('CONFLICT', 'The shortlist is not ready yet.')
  if (e.decision !== 'PENDING') fail('CONFLICT', 'You already decided on this candidate.')
  if (decision === 'PASS' && !reason?.trim())
    fail('VALIDATION', 'Give a reason so the desk can improve the next shortlist.')
  const t = await now()
  let matchId: string | null = null
  if (decision === 'INTERVIEW') {
    const existing = await db.match.findUnique({
      where: { roleId_candidateId: { roleId: e.request.roleId, candidateId: e.candidateId } },
    })
    if (existing) fail('ALREADY_IN_MATCH', 'Already in a match for this role.')
    const m = await db.match.create({
      data: {
        roleId: e.request.roleId,
        companyId: ctx.company.id,
        candidateId: e.candidateId,
        requestedById: userId,
        source: 'SELECT',
        status: 'ACTIVE',
        stage: 'NEW',
        fitScore: e.score,
        requestedAt: t,
        respondBy: t,
        acceptedAt: t,
        companyReplyBy: addHours(t, 48),
        requestSnapshot: { title: e.request.role.title },
      },
    })
    matchId = m.id
    await db.message.create({
      data: {
        matchId: m.id,
        kind: 'SYSTEM',
        body: `Match made through MIYO Select. The MIYO desk will share interview times.`,
        createdAt: t,
      },
    })
    await db.pipelineEvent.create({ data: { matchId: m.id, toStage: 'NEW', byUserId: userId } })
    await notifier.notify(e.candidate.userId, 'SELECT_INTERVIEW', {
      title: `${ctx.company.displayName} wants to interview you`,
      body: `${ctx.company.displayName} wants to interview you for ${e.request.role.title}. The MIYO desk will share times.`,
      href: `/c/matches/${m.id}`,
    })
    if (e.request.assignedAdminId)
      await notifier.notify(e.request.assignedAdminId, 'SELECT_INTERVIEW', {
        title: 'Book an interview',
        body: `${ctx.company.displayName} picked ${e.candidate.firstName} ${e.candidate.lastName}.`,
        href: `/admin/select/${e.requestId}`,
      })
  }
  await db.selectCandidate.update({
    where: { id: entryId },
    data: { decision, passReason: reason?.trim() || null, decidedAt: t, matchId },
  })
  await track('select_candidate_decided', { decision, rank: e.rank }, { userId, companyId: ctx.company.id })
  return { decision, matchId }
}

export async function assignToMe(adminId: string, id: string) {
  const r = await db.selectRequest.findUnique({ where: { id }, include: { company: true, role: true } })
  if (!r) return fail('NOT_FOUND', 'Request not found.')
  await db.selectRequest.update({
    where: { id },
    data: { assignedAdminId: adminId, status: r.status === 'SUBMITTED' ? 'IN_PROGRESS' : r.status },
  })
  const admin = await db.user.findUniqueOrThrow({ where: { id: adminId } })
  await notifyMany(await memberUserIds(r.companyId), 'SELECT_ACCEPTED', {
    title: 'MIYO desk accepted your Select request',
    body: `${admin.fullName} is running the ${r.role.title} shortlist.${r.dueAt ? ` Shortlist due ${formatDate(r.dueAt)}.` : ''}`,
    href: `/r/select/${id}`,
  })
  await audit(adminId, 'select.assign', 'SELECT_REQUEST', id)
  return { assigned: admin.fullName }
}

export async function searchForSelect(id: string, f: { skill?: string; city?: string; minFit?: number }) {
  const r = await db.selectRequest.findUniqueOrThrow({ where: { id }, include: { entries: true } })
  const role = await db.role.findUniqueOrThrow({ where: { id: r.roleId }, include: ROLE_INCLUDE })
  const t = await now()
  const rate = await inrPerAed()
  const taken = new Set([
    ...(await db.match.findMany({ where: { roleId: role.id }, select: { candidateId: true } })).map(
      (m) => m.candidateId,
    ),
    ...r.entries.map((e) => e.candidateId),
  ])
  const pool = await db.candidateProfile.findMany({
    where: { visibility: 'PUBLISHED' },
    include: CANDIDATE_INCLUDE,
  })
  return pool
    .filter((c) => countryCompatible(c, role))
    .filter((c) => !f.city || c.city.toLowerCase().includes(f.city.toLowerCase()))
    .filter(
      (c) => !f.skill || c.skills.some((s) => s.skill.name.toLowerCase().includes(f.skill!.toLowerCase())),
    )
    .map((c) => {
      const fit = fitScore(fitCandidate(c, t), fitRole(role), rate)
      return {
        candidateId: c.id,
        name: `${c.firstName} ${c.lastName}`,
        title: c.currentTitle,
        city: c.city,
        fit: fit.total,
        band: fit.band,
        why: fit.why,
        taken: taken.has(c.id),
      }
    })
    .filter((x) => x.fit >= (f.minFit ?? 0))
    .sort((a, b) => b.fit - a.fit)
    .slice(0, 30)
}

export async function addEntry(adminId: string, id: string, candidateId: string) {
  const r = await db.selectRequest.findUniqueOrThrow({ where: { id }, include: { entries: true } })
  if (['CLOSED', 'CANCELLED', 'AWAITING_PAYMENT'].includes(r.status))
    fail('CONFLICT', 'This request is not open for a shortlist.')
  if (r.entries.length >= 5) fail('VALIDATION', 'A shortlist has at most 5 candidates.')
  if (await db.match.findUnique({ where: { roleId_candidateId: { roleId: r.roleId, candidateId } } }))
    fail('ALREADY_IN_MATCH', 'Already in a match for this role.')
  if (r.entries.some((e) => e.candidateId === candidateId)) fail('CONFLICT', 'Already on the shortlist.')
  const role = await db.role.findUniqueOrThrow({ where: { id: r.roleId }, include: ROLE_INCLUDE })
  const c = await db.candidateProfile.findUniqueOrThrow({
    where: { id: candidateId },
    include: CANDIDATE_INCLUDE,
  })
  const fit = fitScore(fitCandidate(c, await now()), fitRole(role), await inrPerAed())
  const e = await db.selectCandidate.create({
    data: { requestId: id, candidateId, rank: r.entries.length + 1, score: fit.total },
  })
  if (r.status === 'SUBMITTED')
    await db.selectRequest.update({
      where: { id },
      data: { status: 'IN_PROGRESS', assignedAdminId: r.assignedAdminId ?? adminId },
    })
  return e
}

export async function updateEntry(
  id: string,
  entryId: string,
  v: { rank?: number; whyPicked?: string; strengths?: string[]; worthAsking?: string[]; confirmed?: boolean },
) {
  const e = await db.selectCandidate.findFirst({ where: { id: entryId, requestId: id } })
  if (!e) return fail('NOT_FOUND', 'Entry not found.')
  if (v.whyPicked && v.whyPicked.length > 300)
    fail('VALIDATION', 'Keep "Why we picked them" under 300 characters.')
  const t = await now()
  return db.selectCandidate.update({
    where: { id: entryId },
    data: {
      rank: v.rank ?? e.rank,
      whyPicked: v.whyPicked ?? e.whyPicked,
      strengths: v.strengths ? v.strengths.filter(Boolean).slice(0, 3) : undefined,
      worthAsking: v.worthAsking ? v.worthAsking.filter(Boolean).slice(0, 3) : undefined,
      candidateConfirmedAt:
        v.confirmed === undefined
          ? e.candidateConfirmedAt
          : v.confirmed
            ? (e.candidateConfirmedAt ?? t)
            : null,
    },
  })
}

export async function removeEntry(id: string, entryId: string) {
  await db.selectCandidate.deleteMany({ where: { id: entryId, requestId: id } })
  const rest = await db.selectCandidate.findMany({ where: { requestId: id }, orderBy: { rank: 'asc' } })
  for (const [i, e] of rest.entries())
    await db.selectCandidate.update({ where: { id: e.id }, data: { rank: i + 1 } })
}

export async function updateStats(
  adminId: string,
  id: string,
  stats: { scored: number; contacted: number; interested: number; screened: number },
) {
  await db.selectRequest.update({ where: { id }, data: { stats } })
  await audit(adminId, 'select.stats', 'SELECT_REQUEST', id, undefined, stats)
  return stats
}

export async function publishShortlist(adminId: string, id: string) {
  const r = await db.selectRequest.findUniqueOrThrow({
    where: { id },
    include: { entries: true, role: true, company: true },
  })
  const complete = r.entries.filter(
    (e) => e.whyPicked.trim() && json<string[]>(e.strengths, []).length >= 1 && e.candidateConfirmedAt,
  )
  if (r.entries.length < 3 || r.entries.length > 5 || complete.length !== r.entries.length)
    fail(
      'SHORTLIST_INCOMPLETE',
      r.entries.length < 3
        ? `A shortlist needs 3 to 5 candidates. This one has ${r.entries.length}.`
        : 'Every candidate needs "Why we picked them", at least one strength and confirmed interest.',
    )
  const t = await now()
  await db.selectRequest.update({ where: { id }, data: { status: 'SHORTLIST_READY', shortlistSharedAt: t } })
  await notifyMany(
    [...(await memberUserIds(r.companyId)).filter(Boolean), r.role.hiringManagerId],
    'SELECT_SHORTLIST_READY',
    {
      title: 'Shortlist ready',
      body: `Your MIYO Select shortlist for ${r.role.title} is ready: ${r.entries.length} candidates.`,
      href: `/r/select/${id}`,
    },
  )
  await audit(adminId, 'select.publish', 'SELECT_REQUEST', id)
  await track(
    'select_shortlist_published',
    {
      count: r.entries.length,
      hoursToDeliver: r.createdAt ? Math.round((t.getTime() - r.createdAt.getTime()) / 36e5) : null,
    },
    { userId: adminId, companyId: r.companyId },
  )
  return { status: 'SHORTLIST_READY' }
}

export async function closeSelect(
  adminId: string,
  id: string,
  outcome: 'HIRED' | 'NO_HIRE' | 'CANCELLED',
  refund: boolean,
) {
  const r = await db.selectRequest.findUniqueOrThrow({ where: { id } })
  const t = await now()
  if (refund && r.paymentId) await refundPayment(adminId, r.paymentId, 'MIYO Select closed with refund')
  await db.selectRequest.update({ where: { id }, data: { status: 'CLOSED', outcome, closedAt: t } })
  await audit(adminId, 'select.close', 'SELECT_REQUEST', id, { status: r.status }, { outcome, refund })
  await track('select_closed', { outcome, refunded: refund }, { userId: adminId, companyId: r.companyId })
  return { status: 'CLOSED' }
}
