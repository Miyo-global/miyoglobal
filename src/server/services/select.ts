import type { Prisma } from '@prisma/client'
import { db, demoUser, json, lockRow, type Tx } from '../db'
import { now, addDays, addHours } from '../clock'
import { track } from '../events'
import { audit } from '../audit'
import { getSetting, inrPerAed } from '../settings'
import { notifier, notifyMany } from '../adapters/notifications'
import { CANDIDATE_INCLUDE, toCandidateView } from '../serializers/candidate'
import { createCheckout, refundPayment } from './billing'
import { adminUserIds, memberUserIds, type RecruiterCtx } from './company'
import { fitCandidate, fitRole, ROLE_INCLUDE, countryCompatible, requireSeat } from './matching'
import { fitScore } from '@/lib/fit'
import { fail } from '@/lib/errors'
import { formatDate, zoneFor } from '@/lib/dates'
import type { Currency, PayBand } from '@/lib/types'
import {
  INTRODUCTION_FIELDS,
  SELECT_MAX,
  SELECT_MIN,
  SHORTLIST_FIELDS,
  selectTerms,
  type PermissionKind,
  type SelectTerms,
} from '@/lib/select-terms'
import type { CandidateView } from '@/lib/views'

export type Brief = {
  mustHaves: string[]
  dealBreakers: string
  idealBackground: string
  interviewAvailability: string[]
  hiringManagerNotes: string
}
export const EMPTY_BRIEF: Brief = {
  mustHaves: [],
  dealBreakers: '',
  idealBackground: '',
  interviewAvailability: [],
  hiringManagerNotes: '',
}
export type Evidence = { criterion: string; evidence: string }

const OPEN_STATES = ['AWAITING_PAYMENT', 'SUBMITTED', 'IN_PROGRESS', 'SHORTLIST_READY']
/** Until the desk adds the first person, the company can walk away with a full refund. */
export const CANCELLABLE = ['AWAITING_PAYMENT', 'SUBMITTED', 'IN_PROGRESS']
const WORKING = ['SUBMITTED', 'IN_PROGRESS']
const PERMISSION_DAYS = 30
/** Availability older than this has to be checked again before someone is shown. */
const AVAILABILITY_DAYS = 14

export async function selectFee(currency: string) {
  return Number(await getSetting(currency === 'INR' ? 'select_fee_inr' : 'select_fee_aed'))
}

export async function currentTerms(ctx: RecruiterCtx): Promise<SelectTerms> {
  const cur = ctx.company.billingCurrency as Currency
  return selectTerms(await selectFee(cur), cur, ctx.company.taxId)
}

// --- Who may be shown -------------------------------------------------------------------------------------

const ENTRY_INCLUDE = { candidate: { include: CANDIDATE_INCLUDE } } satisfies Prisma.SelectCandidateInclude
const REQUEST_INCLUDE = {
  role: true,
  company: true,
  permissions: true,
  entries: {
    where: { candidate: { user: demoUser } },
    include: ENTRY_INCLUDE,
    orderBy: { rank: 'asc' },
  },
} satisfies Prisma.SelectRequestInclude
export type SelectFull = Prisma.SelectRequestGetPayload<{ include: typeof REQUEST_INCLUDE }>
type Entry = SelectFull['entries'][number]
type Permission = SelectFull['permissions'][number]

export type Block =
  | 'ACCOUNT'
  | 'HIDDEN'
  | 'BLOCKED'
  | 'NOT_ASKED'
  | 'WAITING'
  | 'DECLINED'
  | 'WITHDRAWN'
  | 'EXPIRED'
  | 'OLD_BRIEF'
export const BLOCK_TEXT: Record<Block, string> = {
  ACCOUNT: 'This account is closed or suspended.',
  HIDDEN: 'Their profile is paused or not published.',
  BLOCKED: 'They blocked this company.',
  NOT_ASKED: 'They have not been asked yet.',
  WAITING: 'Waiting for their answer.',
  DECLINED: 'They said no to this role.',
  WITHDRAWN: 'They withdrew. Find someone else.',
  EXPIRED: 'Their permission has run out. Ask again.',
  OLD_BRIEF: 'The brief changed after they agreed. Ask again.',
}

export function permissionBlock(
  perms: Permission[],
  candidateId: string,
  kind: PermissionKind,
  briefVersion: number,
  at: Date,
): Block | null {
  const p = perms.find((x) => x.candidateId === candidateId && x.kind === kind)
  if (!p) return 'NOT_ASKED'
  if (p.status === 'REVOKED' || p.revokedAt) return 'WITHDRAWN'
  if (p.status === 'DECLINED') return 'DECLINED'
  if (p.expiresAt <= at) return 'EXPIRED'
  if (p.status !== 'GRANTED') return 'WAITING'
  if (p.briefVersion !== briefVersion) return 'OLD_BRIEF'
  return null
}

/** The one rule for showing a person to a company through Select. Add, publish, read and decide all use it. */
export function personBlock(
  c: { visibility: string; user: { status: string; deletedAt: Date | null } },
  companyBlocked: boolean,
): Block | null {
  if (c.user.status !== 'ACTIVE' || c.user.deletedAt) return 'ACCOUNT'
  if (companyBlocked) return 'BLOCKED'
  if (c.visibility !== 'PUBLISHED') return 'HIDDEN'
  return null
}

async function blockedIds(companyId: string, tx: Tx = db) {
  return new Set(
    (await tx.blockedCompany.findMany({ where: { companyId }, select: { candidateId: true } })).map(
      (b) => b.candidateId,
    ),
  )
}

export const entryBlock = (r: SelectFull, e: Entry, blocked: Set<string>, at: Date) =>
  personBlock(e.candidate, blocked.has(e.candidateId)) ??
  permissionBlock(r.permissions, e.candidateId, 'SHORTLIST', r.briefVersion, at)

/** What a card still needs before a company may see it. Empty means complete. */
export function missingFrom(r: { brief: unknown }, e: Entry, at: Date): string[] {
  const out: string[] = []
  const must = json<Brief>(r.brief, EMPTY_BRIEF).mustHaves ?? []
  const evidence = json<Evidence[]>(e.mustHaveEvidence, [])
  if (!e.whyPicked.trim()) out.push('why we picked them')
  if (!json<string[]>(e.strengths, []).some((s) => s.trim())) out.push('one strength')
  if (!json<string[]>(e.worthAsking, []).some((s) => s.trim())) out.push('one question to explore')
  if (must.some((m) => !evidence.find((x) => x.criterion === m)?.evidence.trim()))
    out.push('evidence for each must-have')
  if (!e.availability.trim() || !e.availabilityCheckedAt) out.push('availability')
  else if (e.availabilityCheckedAt < addDays(at, -AVAILABILITY_DAYS))
    out.push(`availability checked in the last ${AVAILABILITY_DAYS} days`)
  return out
}

async function load(id: string, where: Prisma.SelectRequestWhereInput = {}): Promise<SelectFull> {
  const r = await db.selectRequest.findFirst({ where: { id, ...where }, include: REQUEST_INCLUDE })
  return r ?? fail('NOT_FOUND', 'Request not found.')
}

// --- Company: brief, order, decisions ---------------------------------------------------------------------

/** Closes shortlists nobody has touched for 30 days. One with a live interview or match stays open. */
export async function sweepSelect() {
  const t = await now()
  const stale = await db.selectRequest.findMany({
    where: { status: 'SHORTLIST_READY', shortlistSharedAt: { lt: addDays(t, -30) } },
    include: { entries: { select: { matchId: true, publishedAt: true, decidedAt: true } } },
  })
  for (const r of stale) {
    const matches = await db.match.findMany({
      where: { id: { in: r.entries.map((e) => e.matchId).filter((x): x is string => !!x) } },
      select: { status: true, closedAt: true },
    })
    // Thirty quiet days, counted from the last thing that happened rather than from the first delivery.
    const recent = addDays(t, -30)
    const touched = [
      ...r.entries.flatMap((e) => [e.publishedAt, e.decidedAt]),
      ...matches.map((m) => m.closedAt),
    ]
    if (touched.some((d) => d && d > recent)) continue
    if (matches.some((m) => ['REQUESTED', 'ACTIVE'].includes(m.status))) continue
    const outcome = matches.some((m) => m.status === 'HIRED') ? 'HIRED' : 'NO_HIRE'
    const done = await db.selectRequest.updateMany({
      where: { id: r.id, status: 'SHORTLIST_READY' },
      data: { status: 'CLOSED', outcome, closedAt: t },
    })
    if (done.count)
      await track('select_closed', { requestId: r.id, outcome }, { companyId: r.companyId, once: r.id })
  }
}

async function briefRole(ctx: RecruiterCtx, roleId: string) {
  const role = await db.role.findFirst({ where: { id: roleId, companyId: ctx.company.id } })
  if (!role || !['OPEN', 'DRAFT'].includes(role.status))
    return fail('ROLE_NOT_OPEN', 'Pick an open or draft role.')
  return role
}

/** Keeps an unfinished brief. Nothing is ordered and no clock starts. Anyone with a seat can write one. */
export async function saveDraft(ctx: RecruiterCtx, userId: string, roleId: string, brief: Brief) {
  requireSeat(ctx)
  const role = await briefRole(ctx, roleId)
  const row = await db.selectBriefDraft.upsert({
    where: { roleId: role.id },
    create: { roleId: role.id, companyId: ctx.company.id, brief, updatedById: userId },
    update: { brief, updatedById: userId },
  })
  return { savedAt: row.updatedAt.toISOString() }
}

export const draftsFor = (ctx: RecruiterCtx) =>
  db.selectBriefDraft.findMany({ where: { companyId: ctx.company.id } })

export async function createSelectRequest(
  ctx: RecruiterCtx,
  userId: string,
  roleId: string,
  brief: Brief,
  approval: { approved: boolean; quotedTotalMinor: number },
) {
  if (!ctx.canAdminBilling)
    fail('NOT_BILLING_ADMIN', 'Only the company owner or an admin can request MIYO Select.')
  if (ctx.company.verificationStatus !== 'VERIFIED')
    fail('COMPANY_NOT_VERIFIED', 'Verify your company to use MIYO Select.')
  const role = await briefRole(ctx, roleId)
  const busy = await db.selectRequest.count({
    where: { roleId, status: { in: OPEN_STATES.filter((s) => s !== 'AWAITING_PAYMENT') } },
  })
  if (busy) fail('SELECT_ALREADY_ACTIVE', `${role.title} already has a MIYO Select request.`)
  if (brief.mustHaves.length < 3) fail('VALIDATION', 'Give three must-haves, so we know who counts.')
  if (!approval.approved) fail('VALIDATION', 'Approve the brief and the terms to continue.')
  const terms = await currentTerms(ctx)
  if (approval.quotedTotalMinor !== terms.totalMinor)
    fail(
      'PRICE_CHANGED',
      'The price changed while you were writing. Check the new total, then approve again.',
      {
        totalMinor: terms.totalMinor,
      },
    )
  const t = await now()
  const order = await db.$transaction(async (tx) => {
    // Two people pressing the button together queue here, so a role can only ever have one open order.
    await lockRow(tx, 'Company', ctx.company.id)
    const active = await tx.selectRequest.findFirst({ where: { roleId, status: { in: OPEN_STATES } } })
    if (active && active.status !== 'AWAITING_PAYMENT')
      return fail('SELECT_ALREADY_ACTIVE', `${role.title} already has a MIYO Select request.`)
    const data = {
      brief,
      approvedAt: t,
      approvedById: userId,
      feeMinor: terms.feeMinor,
      feeCurrency: terms.currency,
      terms: terms as unknown as Prisma.InputJsonValue,
    }
    if (!active) {
      const row = await tx.selectRequest.create({
        data: {
          ...data,
          companyId: ctx.company.id,
          roleId,
          requestedById: userId,
          status: 'AWAITING_PAYMENT',
        },
      })
      return { id: row.id, version: 1, made: true }
    }
    const sessions = await tx.checkoutSession.findMany({
      where: { companyId: ctx.company.id, purpose: 'SELECT_FEE', status: { in: ['OPEN', 'COMPLETED'] } },
      include: { payments: { where: { status: 'PENDING' } } },
    })
    const mine = sessions.filter(
      (s) => json<{ selectRequestId?: string }>(s.payload, {}).selectRequestId === active.id,
    )
    if (mine.some((s) => s.payments.length))
      return fail(
        'CONFLICT',
        'Your bank transfer for this role is being checked. There is nothing more to pay.',
      )
    // A new approval makes older checkout pages useless, so nobody can pay a stale price.
    await tx.checkoutSession.updateMany({
      where: { id: { in: mine.map((s) => s.id) }, status: 'OPEN' },
      data: { status: 'EXPIRED' },
    })
    const changed = JSON.stringify(active.brief) !== JSON.stringify(brief)
    const row = await tx.selectRequest.update({
      where: { id: active.id },
      data: { ...data, briefVersion: changed ? { increment: 1 } : undefined },
    })
    return { id: row.id, version: row.briefVersion, made: false }
  })
  await db.selectBriefDraft.deleteMany({ where: { roleId } })
  if (order.made)
    await track(
      'select_requested',
      { roleId, requestId: order.id },
      { userId, companyId: ctx.company.id, once: order.id },
    )
  await track(
    'select_brief_approved',
    { requestId: order.id, version: order.version, currency: terms.currency, amount: terms.totalMinor },
    { userId, companyId: ctx.company.id, once: `${order.id}:${order.version}` },
  )
  const c = await createCheckout(ctx, userId, {
    purpose: 'SELECT_FEE',
    selectRequestId: order.id,
    returnTo: `/r/select/${order.id}`,
  })
  return { id: order.id, url: c.url }
}

export async function cancelSelect(ctx: RecruiterCtx, userId: string, id: string) {
  if (!ctx.canAdminBilling)
    fail('NOT_BILLING_ADMIN', 'Only the company owner or an admin can cancel an order.')
  const r = await db.selectRequest.findFirst({
    where: { id, companyId: ctx.company.id },
  })
  if (!r) return fail('NOT_FOUND', 'Request not found.')
  const t = await now()
  const done = await db.$transaction(async (tx) => {
    await lockRow(tx, 'Company', ctx.company.id)
    return tx.selectRequest.updateMany({
      where: { id, status: { in: CANCELLABLE }, entries: { none: {} } },
      data: { status: 'CANCELLED', outcome: 'CANCELLED', closedAt: t },
    })
  })
  if (!done.count)
    fail(
      'CONFLICT',
      'The desk has already added someone, so this order can no longer be cancelled here. Write to the MIYO desk.',
    )
  // Read again: a payment may have landed while this was being cancelled.
  const { paymentId } = await db.selectRequest.findUniqueOrThrow({ where: { id } })
  if (paymentId) {
    const desk = await db.user.findFirst({ where: { role: 'ADMIN' } })
    if (desk) await refundPayment(desk.id, paymentId, 'Cancelled by the company before work started')
  }
  await track(
    'select_closed',
    { requestId: id, outcome: 'CANCELLED', refunded: !!paymentId },
    { userId, companyId: ctx.company.id, once: id },
  )
  return { status: 'CANCELLED' }
}

/**
 * A role is closing. An order with nobody added is cancelled and refunded; one where people were already asked
 * has to be ended by the desk, so nobody is left waiting.
 */
export async function endOrdersForRole(ctx: RecruiterCtx | null, userId: string, roleId: string) {
  const open = await db.selectRequest.findMany({
    where: { roleId, status: { in: CANCELLABLE } },
    include: { entries: { select: { id: true } } },
  })
  if (ctx) {
    if (open.some((r) => r.entries.length))
      fail('CONFLICT', 'MIYO Select is working on this role. Ask the desk to close that order first.')
    if (open.some((r) => r.paymentId) && !ctx.canAdminBilling)
      fail('NOT_BILLING_ADMIN', 'This role has a paid Select order. Ask the company owner to close it.')
    for (const r of open) await cancelSelect(ctx, userId, r.id)
  }
}

export type ShortlistItem =
  | { id: string; rank: number; available: false; decision: string }
  | {
      id: string
      rank: number
      available: true
      score: number
      whyPicked: string
      strengths: string[]
      worthAsking: string[]
      evidence: Evidence[]
      availability: string
      availabilityCheckedAt: string | null
      payBand: PayBand
      decision: string
      passReason: string | null
      introduction: boolean
      match: {
        id: string
        state: 'ASKED' | 'ACCEPTED' | 'BOOKED' | 'HIRED' | 'ENDED'
        when: string | null
      } | null
      candidate: CandidateView
    }

/**
 * Everything a company may read about its shortlist, open or closed. Names stay first name and initial;
 * someone who withdrew, paused or blocked the company becomes an empty slot on the next load.
 */
export async function shortlistFor(companyId: string, id: string) {
  const r = await load(id, { companyId })
  const shared = !!r.shortlistSharedAt && ['SHORTLIST_READY', 'CLOSED'].includes(r.status)
  const f = await factsFor(r)
  if (!shared) return { request: r, items: [] as ShortlistItem[], owed: 0 }
  const { blocked, at: t } = f
  const role = await db.role.findUniqueOrThrow({ where: { id: r.roleId }, include: ROLE_INCLUDE })
  const rate = await inrPerAed()
  const matches = await db.match.findMany({
    where: { companyId, id: { in: r.entries.map((e) => e.matchId).filter((x): x is string => !!x) } },
    include: {
      interviews: { where: { status: { in: ['CONFIRMED', 'DONE'] } }, orderBy: { chosenSlot: 'desc' } },
    },
  })
  const items = r.entries
    .filter((e) => e.publishedAt)
    .map((e): ShortlistItem => {
      if (entryBlock(r, e, blocked, t))
        return { id: e.id, rank: e.rank, available: false, decision: e.decision }
      const m = matches.find((x) => x.id === e.matchId)
      const booked = m?.interviews[0]?.chosenSlot ?? null
      return {
        id: e.id,
        rank: e.rank,
        available: true,
        score: e.score,
        whyPicked: e.whyPicked,
        strengths: json<string[]>(e.strengths, []),
        worthAsking: json<string[]>(e.worthAsking, []),
        evidence: json<Evidence[]>(e.mustHaveEvidence, []),
        availability: e.availability,
        availabilityCheckedAt: e.availabilityCheckedAt?.toISOString() ?? null,
        payBand: fitScore(fitCandidate(e.candidate, t), fitRole(role), rate).band,
        decision: e.decision,
        passReason: e.passReason,
        introduction: !permissionBlock(r.permissions, e.candidateId, 'INTRODUCTION', r.briefVersion, t),
        match: m
          ? {
              id: m.id,
              state:
                m.status === 'HIRED'
                  ? 'HIRED'
                  : m.status === 'REQUESTED'
                    ? 'ASKED'
                    : m.status !== 'ACTIVE'
                      ? 'ENDED'
                      : booked
                        ? 'BOOKED'
                        : 'ACCEPTED',
              when: booked?.toISOString() ?? null,
            }
          : null,
        candidate: toCandidateView(e.candidate, { revealed: false, at: t }),
      }
    })
  return { request: r, items, owed: owed(r, f) }
}

export async function decideEntry(
  ctx: RecruiterCtx,
  userId: string,
  entryId: string,
  decision: 'INTERVIEW' | 'PASS',
  reason?: string,
) {
  requireSeat(ctx)
  const found = await db.selectCandidate.findFirst({
    where: { id: entryId, request: { companyId: ctx.company.id }, publishedAt: { not: null } },
    select: { requestId: true },
  })
  if (!found) return fail('NOT_FOUND', 'Candidate not found.')
  if (decision === 'PASS' && !reason?.trim())
    fail('VALIDATION', 'Give a reason so the desk can improve the next shortlist.')
  const t = await now()
  const done = await db.$transaction(async (tx) => {
    await lockRow(tx, 'Company', ctx.company.id)
    const r = (await tx.selectRequest.findUniqueOrThrow({
      where: { id: found.requestId },
      include: REQUEST_INCLUDE,
    })) as SelectFull
    const e = r.entries.find((x) => x.id === entryId)!
    // A retry of the same answer gets the same result, with nothing written twice.
    if (e.decision === decision) return { repeat: true as const, matchId: e.matchId, active: false, r, e }
    if (r.status !== 'SHORTLIST_READY') return fail('CONFLICT', 'This shortlist is not open for decisions.')
    if (e.decision !== 'PENDING') return fail('CONFLICT', 'You already decided on this candidate.')
    if (entryBlock(r, e, await blockedIds(ctx.company.id, tx), t))
      return fail(
        'CANDIDATE_UNAVAILABLE',
        'This person is no longer available. The desk will look for someone else.',
      )
    let matchId: string | null = null
    let active = false
    if (decision === 'INTERVIEW') {
      const existing = await tx.match.findUnique({
        where: { roleId_candidateId: { roleId: r.roleId, candidateId: e.candidateId } },
      })
      if (existing && !['ACTIVE', 'REQUESTED'].includes(existing.status))
        return fail(
          'ALREADY_IN_MATCH',
          'You spoke about this role before and it ended. Ask the desk before trying again.',
        )
      if (existing) {
        matchId = existing.id
        active = existing.status === 'ACTIVE'
      } else {
        // Identity and contact are released only with a live introduction permission. Without one they are asked first.
        active = !permissionBlock(r.permissions, e.candidateId, 'INTRODUCTION', r.briefVersion, t)
        const m = await tx.match.create({
          data: {
            roleId: r.roleId,
            companyId: ctx.company.id,
            candidateId: e.candidateId,
            requestedById: userId,
            source: 'SELECT',
            status: active ? 'ACTIVE' : 'REQUESTED',
            stage: 'NEW',
            fitScore: e.score,
            requestedAt: t,
            respondBy: active ? t : addHours(t, 48),
            acceptedAt: active ? t : null,
            companyReplyBy: active ? addHours(t, 48) : null,
            requestSnapshot: {
              title: r.role.title,
              payMinMinor: r.role.payMinMinor,
              payMaxMinor: r.role.payMaxMinor,
              payCurrency: r.role.payCurrency,
              payPeriod: r.role.payPeriod,
            },
          },
        })
        matchId = m.id
        if (active) {
          await tx.message.create({
            data: {
              matchId: m.id,
              kind: 'SYSTEM',
              body: 'Introduced through MIYO Select. An interview is booked once a time is picked here.',
              createdAt: t,
            },
          })
          await tx.pipelineEvent.create({ data: { matchId: m.id, toStage: 'NEW', byUserId: userId } })
        }
      }
    }
    await tx.selectCandidate.update({
      where: { id: entryId },
      data: { decision, passReason: reason?.trim() || null, decidedAt: t, matchId },
    })
    return { repeat: false as const, matchId, active, r, e }
  })
  if (done.repeat) return { decision, matchId: done.matchId }
  const { r, e, matchId, active } = done
  if (decision === 'INTERVIEW') {
    await notifier.notify(e.candidate.userId, active ? 'SELECT_INTERVIEW' : 'MATCH_REQUESTED', {
      title: `${ctx.company.displayName} wants to interview you`,
      body: active
        ? `${ctx.company.displayName} wants to interview you for ${r.role.title}. You will be asked to pick a time.`
        : `${ctx.company.displayName} wants to interview you for ${r.role.title}. Say yes within 48 hours to share your name and contact details.`,
      href: `/c/matches/${matchId}`,
      dedupeKey: `select-interview:${entryId}`,
    })
  }
  const desk = r.assignedAdminId ? [r.assignedAdminId] : await adminUserIds()
  await notifyMany(desk, 'SELECT_INTERVIEW', {
    title: decision === 'PASS' ? 'A shortlist pass' : active ? 'Book an interview' : 'Waiting for a yes',
    body:
      decision === 'PASS'
        ? `${ctx.company.displayName} passed on ${e.candidate.firstName}: ${reason!.trim()}`
        : `${ctx.company.displayName} picked ${e.candidate.firstName} ${e.candidate.lastName}.`,
    href: `/admin/select/${r.id}`,
    dedupeKey: `select-decision:${entryId}`,
  })
  await track(
    'select_candidate_decided',
    { requestId: r.id, decision, rank: e.rank },
    { userId, companyId: ctx.company.id, once: entryId },
  )
  return { decision, matchId }
}

// --- Candidate: permission --------------------------------------------------------------------------------

export async function permissionsForCandidate(candidateId: string) {
  return db.selectPermission.findMany({
    where: { candidateId },
    include: { request: { include: { role: true, company: true } } },
    orderBy: { createdAt: 'desc' },
  })
}

/** A candidate's own answer. Saying no, or withdrawing later, takes effect at once. */
export async function answerPermission(
  userId: string,
  candidateId: string,
  id: string,
  answer: 'GRANT' | 'DECLINE' | 'WITHDRAW',
) {
  const p = await db.selectPermission.findFirst({
    where: { id, candidateId },
    include: { request: { include: { role: true, company: true } }, candidate: true },
  })
  if (!p) return fail('NOT_FOUND', 'That request is not here any more.')
  const t = await now()
  const kind = p.kind as PermissionKind
  if (answer === 'WITHDRAW') return withdrawPermission(p, { userId, candidateId, at: t })
  if (!OPEN_STATES.includes(p.request.status))
    fail('CONFLICT', 'This search has ended, so there is nothing to answer.')
  if (p.expiresAt <= t)
    fail('CONFLICT', 'This question has expired. The desk will ask again if the role is still open.')
  if (answer === 'GRANT' && kind === 'INTRODUCTION') {
    const first = await db.selectPermission.findFirst({
      where: { requestId: p.requestId, candidateId, kind: 'SHORTLIST', status: 'GRANTED' },
    })
    if (!first) fail('CONFLICT', 'Agree to be on the shortlist first.')
  }
  const status = answer === 'GRANT' ? 'GRANTED' : 'DECLINED'
  const n = await db.selectPermission.updateMany({
    where: { id, status: 'PENDING' },
    data: {
      status,
      decidedAt: t,
      actorId: userId,
      source: 'CANDIDATE',
      expiresAt: addDays(t, PERMISSION_DAYS),
    },
  })
  if (!n.count) fail('CONFLICT', 'You already answered this.')
  await audit(userId, `select.permission_${status.toLowerCase()}`, 'SELECT_PERMISSION', id, undefined, {
    kind,
  })
  await track(
    'select_permission_recorded',
    { requestId: p.requestId, kind, status },
    { userId, companyId: p.companyId, once: `${id}:${status}` },
  )
  await notifyMany(await deskFor(p.request), 'SELECT_PERMISSION', {
    title: answer === 'GRANT' ? 'A candidate said yes' : 'A candidate said no',
    body: `${p.candidate.firstName}: ${kind === 'SHORTLIST' ? 'shortlist' : 'introduction'} for ${p.request.role.title}.`,
    href: `/admin/select/${p.requestId}`,
  })
  return { status }
}

const deskFor = async (r: { assignedAdminId: string | null }) =>
  r.assignedAdminId ? [r.assignedAdminId] : await adminUserIds()

async function withdrawPermission(
  p: Prisma.SelectPermissionGetPayload<{
    include: { request: { include: { role: true; company: true } }; candidate: true }
  }>,
  by: { userId: string; candidateId: string; at: Date },
) {
  const kinds = p.kind === 'SHORTLIST' ? ['SHORTLIST', 'INTRODUCTION'] : ['INTRODUCTION']
  const result = await db.$transaction(async (tx) => {
    await lockRow(tx, 'Company', p.companyId)
    const n = await tx.selectPermission.updateMany({
      where: {
        requestId: p.requestId,
        candidateId: by.candidateId,
        kind: { in: kinds },
        status: { in: ['GRANTED', 'PENDING'] },
      },
      data: { status: 'REVOKED', revokedAt: by.at, actorId: by.userId },
    })
    if (!n.count) return null
    // The introduction this answer allowed ends too, which also closes contact details and the résumé.
    const ended = await tx.match.findMany({
      where: { roleId: p.roleId, candidateId: by.candidateId, status: { in: ['ACTIVE', 'REQUESTED'] } },
    })
    // A conversation that had already ended keeps its history, but stops showing who they are.
    await tx.match.updateMany({
      where: { roleId: p.roleId, candidateId: by.candidateId, status: { in: ['CLOSED', 'EXPIRED'] } },
      data: { closedReason: 'CANDIDATE_WITHDREW' },
    })
    for (const m of ended) {
      await tx.match.update({
        where: { id: m.id },
        data: { status: 'CLOSED', stage: 'CLOSED', closedAt: by.at, closedReason: 'CANDIDATE_WITHDREW' },
      })
      await tx.interview.updateMany({
        where: { matchId: m.id, status: { in: ['PROPOSED', 'CONFIRMED'] } },
        data: { status: 'CANCELLED' },
      })
      await tx.message.create({
        data: {
          matchId: m.id,
          kind: 'SYSTEM',
          body: `${p.candidate.firstName} withdrew from this role. The chat is now read-only.`,
          createdAt: by.at,
        },
      })
      await tx.pipelineEvent.create({ data: { matchId: m.id, fromStage: m.stage, toStage: 'CLOSED' } })
    }
    return { ended: ended.length }
  })
  if (!result) return { status: 'REVOKED' }
  await audit(
    by.userId,
    'select.permission_withdrawn',
    'SELECT_PERMISSION',
    p.id,
    { status: p.status },
    { kinds },
  )
  await track(
    'select_permission_withdrawn',
    { requestId: p.requestId, kind: p.kind },
    { userId: by.userId, companyId: p.companyId, once: `${p.id}:${by.at.getTime()}` },
  )
  await notifyMany(await deskFor(p.request), 'SELECT_PERMISSION', {
    title: p.kind === 'SHORTLIST' ? 'A candidate withdrew' : 'An introduction was withdrawn',
    body:
      p.kind === 'SHORTLIST'
        ? `${p.candidate.firstName} withdrew from ${p.request.role.title} and no longer shows on the shortlist.`
        : `${p.candidate.firstName} no longer agrees to share contact details for ${p.request.role.title}.`,
    href: `/admin/select/${p.requestId}`,
  })
  if (result.ended)
    await notifyMany(await memberUserIds(p.companyId), 'MATCH_WITHDRAWN', {
      title: `${p.candidate.firstName} withdrew`,
      body: `${p.candidate.firstName} withdrew from ${p.request.role.title}. The desk will suggest someone else.`,
      href: `/r/select/${p.requestId}`,
    })
  return { status: 'REVOKED' }
}

// --- Desk -------------------------------------------------------------------------------------------------

export async function assignToMe(adminId: string, id: string) {
  const r = await db.selectRequest.findUnique({ where: { id }, include: { company: true, role: true } })
  if (!r) return fail('NOT_FOUND', 'Request not found.')
  if (!WORKING.includes(r.status) && r.status !== 'SHORTLIST_READY')
    fail('CONFLICT', 'Only a paid, open order can be claimed.')
  const first = r.assignedAdminId !== adminId
  await db.selectRequest.update({
    where: { id },
    data: { assignedAdminId: adminId, status: r.status === 'SUBMITTED' ? 'IN_PROGRESS' : r.status },
  })
  const admin = await db.user.findUniqueOrThrow({ where: { id: adminId } })
  if (first)
    await notifyMany(await memberUserIds(r.companyId), 'SELECT_ACCEPTED', {
      title: 'MIYO desk accepted your Select request',
      body: `${admin.fullName} is running the ${r.role.title} shortlist.${r.dueAt ? ` Shortlist due ${formatDate(r.dueAt, zoneFor(r.company.country))}.` : ''}`,
      href: `/r/select/${id}`,
      dedupeKey: `select-accepted:${id}:${adminId}`,
    })
  await audit(adminId, 'select.assign', 'SELECT_REQUEST', id)
  return { assigned: admin.fullName }
}

export async function logContact(adminId: string, id: string, note: string) {
  if (!note.trim()) fail('NOTE_REQUIRED', 'Say who you spoke to and what was agreed.')
  const t = await now()
  await db.selectRequest.update({ where: { id }, data: { lastContactAt: t } })
  await audit(adminId, 'select.contact', 'SELECT_REQUEST', id, undefined, { note: note.trim() })
  return { lastContactAt: t.toISOString() }
}

export async function searchForSelect(id: string, f: { skill?: string; city?: string; minFit?: number }) {
  const r = await db.selectRequest.findUniqueOrThrow({ where: { id }, include: { entries: true } })
  const role = await db.role.findUniqueOrThrow({ where: { id: r.roleId }, include: ROLE_INCLUDE })
  const t = await now()
  const rate = await inrPerAed()
  const blocked = await blockedIds(r.companyId)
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
    .filter((c) => !personBlock(c, blocked.has(c.id)) && countryCompatible(c, role))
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

type Facts = { blocked: Set<string>; ended: Set<string>; at: Date }

/** What decides whether a published person still counts: blocks, and interviews that ended before they began. */
async function factsFor(r: SelectFull, tx: Tx = db): Promise<Facts> {
  const ids = r.entries.map((e) => e.matchId).filter((x): x is string => !!x)
  const ended = ids.length
    ? await tx.match.findMany({
        where: {
          id: { in: ids },
          OR: [{ status: { in: ['DECLINED', 'EXPIRED'] } }, { closedReason: 'CANDIDATE_WITHDREW' }],
        },
        select: { id: true },
      })
    : []
  return {
    blocked: await blockedIds(r.companyId, tx),
    ended: new Set(ended.map((m) => m.id)),
    at: await now(),
  }
}

/** Published, and gone before the company could meet them: withdrew, said no, or never answered. */
const isLost = (r: SelectFull, e: Entry, f: Facts) =>
  !!e.publishedAt &&
  e.decision !== 'PASS' &&
  (!!entryBlock(r, e, f.blocked, f.at) || (!!e.matchId && f.ended.has(e.matchId)))

/** How many replacements the desk still owes, after those it already published. */
function owed(r: SelectFull, f: Facts) {
  if (r.status !== 'SHORTLIST_READY') return 0
  const lost = r.entries.filter((e) => isLost(r, e, f)).length
  const replaced = r.entries.filter((e) => e.publishedAt && e.publishedAt > r.shortlistSharedAt!).length
  return Math.max(0, lost - replaced)
}

/** Before publication the desk edits freely. Afterwards it can only add a replacement it owes. */
const editable = (r: SelectFull, f: Facts) => WORKING.includes(r.status) || owed(r, f) > 0
const showable = (r: SelectFull, f: Facts) => r.entries.filter((e) => !isLost(r, e, f))

export async function addEntry(adminId: string, id: string, candidateId: string) {
  const t = await now()
  const rate = await inrPerAed()
  const head = await load(id)
  return db.$transaction(async (tx) => {
    await lockRow(tx, 'Company', head.companyId)
    const r = (await tx.selectRequest.findUniqueOrThrow({
      where: { id },
      include: REQUEST_INCLUDE,
    })) as SelectFull
    const f = await factsFor(r, tx)
    const { blocked } = f
    if (!editable(r, f)) return fail('CONFLICT', 'This request is not open for a shortlist.')
    if (showable(r, f).length >= SELECT_MAX)
      return fail('VALIDATION', `A shortlist has at most ${SELECT_MAX} candidates.`)
    if (r.entries.some((e) => e.candidateId === candidateId))
      return fail('CONFLICT', 'Already on the shortlist.')
    if (await tx.match.findUnique({ where: { roleId_candidateId: { roleId: r.roleId, candidateId } } }))
      return fail('ALREADY_IN_MATCH', 'Already in a match for this role.')
    const c = await tx.candidateProfile.findUnique({ where: { id: candidateId }, include: CANDIDATE_INCLUDE })
    if (!c) return fail('NOT_FOUND', 'Candidate not found.')
    const why = personBlock(c, blocked.has(c.id))
    if (why) return fail('CANDIDATE_UNAVAILABLE', BLOCK_TEXT[why])
    const role = await tx.role.findUniqueOrThrow({ where: { id: r.roleId }, include: ROLE_INCLUDE })
    const e = await tx.selectCandidate.create({
      data: {
        requestId: id,
        candidateId,
        rank: Math.max(0, ...r.entries.map((x) => x.rank)) + 1,
        score: fitScore(fitCandidate(c, t), fitRole(role), rate).total,
      },
    })
    if (r.status === 'SUBMITTED')
      await tx.selectRequest.update({
        where: { id },
        data: { status: 'IN_PROGRESS', assignedAdminId: r.assignedAdminId ?? adminId },
      })
    return e
  })
}

async function entryOf(id: string, entryId: string) {
  const r = await load(id)
  const e = r.entries.find((x) => x.id === entryId)
  return e ? { r, e } : fail('NOT_FOUND', 'Entry not found.')
}

/** An unpublished card. Once a company has seen a card its words do not change. */
async function openEntry(id: string, entryId: string) {
  const { r, e } = await entryOf(id, entryId)
  if (e.publishedAt || !editable(r, await factsFor(r)))
    fail('CONFLICT', 'This card is published, so it can no longer be changed.')
  return { r, e }
}

/** A card whose person can still be asked: permission runs out, so this includes published cards. */
async function askableEntry(id: string, entryId: string) {
  const { r, e } = await entryOf(id, entryId)
  if (!WORKING.includes(r.status) && r.status !== 'SHORTLIST_READY')
    fail('CONFLICT', 'This order is not open, so there is nothing to ask.')
  return { r, e }
}

/** Creates both questions for a candidate, or asks again where an answer has lapsed. */
export async function askPermission(adminId: string, id: string, entryId: string) {
  const { r, e } = await askableEntry(id, entryId)
  const t = await now()
  let asked = 0
  for (const kind of ['SHORTLIST', 'INTRODUCTION'] as const) {
    const state = permissionBlock(r.permissions, e.candidateId, kind, r.briefVersion, t)
    if (state === null || state === 'WAITING') continue
    if (state === 'DECLINED' || state === 'WITHDRAWN')
      fail('CONFLICT', 'They already said no to this role. Do not ask again.')
    const data = {
      companyId: r.companyId,
      roleId: r.roleId,
      briefVersion: r.briefVersion,
      fields: [...(kind === 'SHORTLIST' ? SHORTLIST_FIELDS : INTRODUCTION_FIELDS)],
      status: 'PENDING',
      source: 'CANDIDATE',
      evidenceRef: null,
      actorId: adminId,
      decidedAt: null,
      expiresAt: addDays(t, 7),
    }
    await db.selectPermission.upsert({
      where: { requestId_candidateId_kind: { requestId: id, candidateId: e.candidateId, kind } },
      create: { ...data, requestId: id, candidateId: e.candidateId, kind },
      update: data,
    })
    asked++
  }
  if (!asked) return { asked }
  await db.selectRequest.update({ where: { id }, data: { lastContactAt: t } })
  await notifier.notify(e.candidate.userId, 'SELECT_PERMISSION_ASKED', {
    title: `${r.company.displayName} may want to meet you`,
    body: `Can MIYO show ${r.company.displayName} your pitch for ${r.role.title}? You decide, and you can change your mind.`,
    href: '/c/select',
  })
  await audit(adminId, 'select.permission_asked', 'SELECT_REQUEST', id, undefined, {
    candidateId: e.candidateId,
  })
  return { asked }
}

/** An answer given outside the app, such as on a screening call. It needs a reference the desk can find again. */
export async function recordPermission(
  adminId: string,
  id: string,
  entryId: string,
  v: { kind: PermissionKind; granted: boolean; evidenceRef: string },
) {
  if (v.evidenceRef.trim().length < 6)
    fail('NOTE_REQUIRED', 'Add a reference to the call note or message where they answered.')
  const { r, e } = await askableEntry(id, entryId)
  const t = await now()
  const prev = r.permissions.find((p) => p.candidateId === e.candidateId && p.kind === v.kind)
  if (v.granted && prev && ['REVOKED', 'DECLINED'].includes(prev.status))
    fail('CONFLICT', 'They said no in the app. Only they can change that.')
  if (v.granted && v.kind === 'INTRODUCTION') {
    const first = permissionBlock(r.permissions, e.candidateId, 'SHORTLIST', r.briefVersion, t)
    if (first) fail('PERMISSION_NEEDED', 'Record their answer about the shortlist first.')
  }
  const data = {
    companyId: r.companyId,
    roleId: r.roleId,
    briefVersion: r.briefVersion,
    fields: [...(v.kind === 'SHORTLIST' ? SHORTLIST_FIELDS : INTRODUCTION_FIELDS)],
    status: v.granted ? 'GRANTED' : 'DECLINED',
    source: 'DESK',
    evidenceRef: v.evidenceRef.trim(),
    actorId: adminId,
    decidedAt: t,
    expiresAt: addDays(t, PERMISSION_DAYS),
  }
  const key = { requestId_candidateId_kind: { requestId: id, candidateId: e.candidateId, kind: v.kind } }
  const p = await db.$transaction(async (tx) => {
    const row = await tx.selectPermission.upsert({
      where: key,
      create: { ...data, requestId: id, candidateId: e.candidateId, kind: v.kind },
      update: {},
    })
    if (row.evidenceRef === data.evidenceRef && row.decidedAt?.getTime() === t.getTime()) return row
    // Conditional on purpose: a "no" they gave in the app while this was being typed must not turn into a yes.
    const n = await tx.selectPermission.updateMany({
      where: { id: row.id, ...(v.granted ? { status: { notIn: ['REVOKED', 'DECLINED'] } } : {}) },
      data,
    })
    if (!n.count) return fail('CONFLICT', 'They said no in the app. Only they can change that.')
    return row
  })
  await db.selectRequest.update({ where: { id }, data: { lastContactAt: t } })
  await audit(adminId, 'select.permission_recorded', 'SELECT_PERMISSION', p.id, undefined, {
    kind: v.kind,
    status: data.status,
    evidenceRef: data.evidenceRef,
  })
  await track(
    'select_permission_recorded',
    { requestId: id, kind: v.kind, status: data.status, source: 'DESK' },
    { userId: adminId, companyId: r.companyId, once: `${p.id}:${data.status}:${r.briefVersion}` },
  )
  return { status: data.status }
}

export async function updateEntry(
  id: string,
  entryId: string,
  v: {
    rank?: number
    whyPicked?: string
    strengths?: string[]
    worthAsking?: string[]
    evidence?: Evidence[]
    availability?: string
  },
) {
  const { r, e } = await openEntry(id, entryId)
  if (v.whyPicked && v.whyPicked.length > 300)
    fail('VALIDATION', 'Keep "Why we picked them" under 300 characters.')
  const t = await now()
  const must = json<Brief>(r.brief, EMPTY_BRIEF).mustHaves
  return db.$transaction(async (tx) => {
    if (v.rank !== undefined && v.rank !== e.rank) {
      const other = r.entries.find((x) => x.rank === v.rank)
      if (other?.publishedAt) return fail('CONFLICT', 'That position belongs to someone already published.')
      if (other) await tx.selectCandidate.update({ where: { id: other.id }, data: { rank: e.rank } })
    }
    return tx.selectCandidate.update({
      where: { id: entryId },
      data: {
        rank: v.rank,
        whyPicked: v.whyPicked,
        strengths: v.strengths?.filter(Boolean).slice(0, 3),
        worthAsking: v.worthAsking?.filter(Boolean).slice(0, 3),
        mustHaveEvidence: v.evidence?.filter((x) => must.includes(x.criterion)),
        availability: v.availability,
        availabilityCheckedAt: v.availability?.trim() ? t : undefined,
      },
    })
  })
}

export async function removeEntry(id: string, entryId: string) {
  const { e } = await openEntry(id, entryId)
  await db.$transaction(async (tx) => {
    await tx.selectCandidate.delete({ where: { id: e.id } })
    const rest = await tx.selectCandidate.findMany({ where: { requestId: id }, orderBy: { rank: 'asc' } })
    for (const [i, x] of rest.entries())
      if (x.rank !== i + 1) await tx.selectCandidate.update({ where: { id: x.id }, data: { rank: i + 1 } })
  })
}

export async function updateStats(
  adminId: string,
  id: string,
  stats: { scored: number; contacted: number; interested: number; screened: number },
) {
  if (
    stats.screened > stats.contacted ||
    stats.interested > stats.contacted ||
    stats.contacted > stats.scored
  )
    fail(
      'VALIDATION',
      'Each number has to fit inside the one before it: looked at, contacted, then interested and screened.',
    )
  await db.selectRequest.update({ where: { id }, data: { stats } })
  await audit(adminId, 'select.stats', 'SELECT_REQUEST', id, undefined, stats)
  return stats
}

/** Publishes the whole shortlist once, or later a replacement for someone who dropped out. */
export async function publishShortlist(adminId: string, id: string) {
  const head = await load(id)
  const t = await now()
  const done = await db.$transaction(async (tx) => {
    await lockRow(tx, 'Company', head.companyId)
    const r = (await tx.selectRequest.findUniqueOrThrow({
      where: { id },
      include: REQUEST_INCLUDE,
    })) as SelectFull
    const f = await factsFor(r, tx)
    const { blocked } = f
    const fresh = r.entries.filter((e) => !e.publishedAt)
    if (r.status === 'SHORTLIST_READY' && !fresh.length) return { r, n: 0, total: 0 }
    if (!editable(r, f)) return fail('CONFLICT', 'Only a paid, open order can be published.')
    if (r.company.verificationStatus !== 'VERIFIED')
      return fail(
        'COMPANY_NOT_VERIFIED',
        `${r.company.displayName} is not verified any more. Resolve that first.`,
      )
    const paid = r.paymentId ? await tx.payment.findUnique({ where: { id: r.paymentId } }) : null
    const external = await tx.externalPayment.count({ where: { requestId: id, reversedAt: null } })
    if (paid?.status !== 'SUCCEEDED' && !external)
      return fail('CONFLICT', 'The payment for this order is not confirmed.')
    const visible = showable(r, f)
    const first = !r.shortlistSharedAt
    if ((first && visible.length < SELECT_MIN) || visible.length > SELECT_MAX)
      return fail(
        'SHORTLIST_INCOMPLETE',
        `A shortlist needs ${SELECT_MIN} to ${SELECT_MAX} candidates. This one has ${visible.length}.`,
      )
    for (const e of fresh) {
      const met = await tx.match.findUnique({
        where: { roleId_candidateId: { roleId: r.roleId, candidateId: e.candidateId } },
      })
      if (met)
        return fail(
          'ALREADY_IN_MATCH',
          `${e.candidate.firstName} is already talking, or has talked, to this company about this role.`,
        )
      const why = entryBlock(r, e, blocked, t)
      if (why) return fail('PERMISSION_NEEDED', `${e.candidate.firstName}: ${BLOCK_TEXT[why]}`)
      const gaps = missingFrom(r, e, t)
      if (gaps.length)
        return fail('SHORTLIST_INCOMPLETE', `${e.candidate.firstName} still needs ${gaps.join(', ')}.`)
    }
    await tx.selectCandidate.updateMany({
      where: { id: { in: fresh.map((e) => e.id) } },
      data: { publishedAt: t },
    })
    await tx.selectRequest.update({
      where: { id },
      data: { status: 'SHORTLIST_READY', shortlistSharedAt: r.shortlistSharedAt ?? t },
    })
    return { r, n: fresh.length, total: visible.length }
  })
  if (!done.n) return { status: 'SHORTLIST_READY', published: 0 }
  const { r, n, total } = done
  const replacement = !!r.shortlistSharedAt
  await notifyMany(
    [...(await memberUserIds(r.companyId)), r.role.hiringManagerId],
    'SELECT_SHORTLIST_READY',
    {
      title: replacement ? 'A new person on your shortlist' : 'Shortlist ready',
      body: replacement
        ? `The desk added ${n} ${n === 1 ? 'replacement' : 'replacements'} for ${r.role.title}.`
        : `Your MIYO Select shortlist for ${r.role.title} is ready: ${total} candidates.`,
      href: `/r/select/${id}`,
      dedupeKey: replacement ? undefined : `select-ready:${id}`,
    },
  )
  await audit(adminId, 'select.publish', 'SELECT_REQUEST', id, undefined, { published: n, replacement })
  await track(
    'select_shortlist_published',
    {
      requestId: id,
      count: total,
      replacement,
      onTime: r.dueAt ? t <= r.dueAt : null,
      hoursToDeliver: r.kickoffAt ? Math.round((t.getTime() - r.kickoffAt.getTime()) / 36e5) : null,
    },
    { userId: adminId, companyId: r.companyId, once: replacement ? `${id}:${t.getTime()}` : id },
  )
  return { status: 'SHORTLIST_READY', published: n }
}

export async function closeSelect(
  adminId: string,
  id: string,
  outcome: 'HIRED' | 'NO_HIRE' | 'CANCELLED',
  refund: boolean,
) {
  const r = await db.selectRequest.findUniqueOrThrow({ where: { id }, include: { entries: true } })
  const matches = await db.match.findMany({
    where: { id: { in: r.entries.map((e) => e.matchId).filter((x): x is string => !!x) } },
    select: { status: true },
  })
  if (outcome === 'NO_HIRE' && matches.some((m) => m.status === 'HIRED'))
    fail('CONFLICT', 'Someone from this shortlist was hired, so it cannot close as no hire.')
  const t = await now()
  const done = await db.selectRequest.updateMany({
    where: { id, status: { notIn: ['CLOSED', 'CANCELLED'] } },
    data: { status: 'CLOSED', outcome, closedAt: t },
  })
  if (!done.count) fail('CONFLICT', 'This order is already closed.')
  if (refund && r.paymentId) await refundPayment(adminId, r.paymentId, 'MIYO Select closed with refund')
  await audit(adminId, 'select.close', 'SELECT_REQUEST', id, { status: r.status }, { outcome, refund })
  await track(
    'select_closed',
    { requestId: id, outcome, refunded: refund },
    { userId: adminId, companyId: r.companyId, once: id },
  )
  return { status: 'CLOSED' }
}

/** Everything the desk page needs, with the reason behind each open item. */
export async function deskView(id: string) {
  const r = await db.selectRequest.findUnique({ where: { id }, include: REQUEST_INCLUDE })
  if (!r) return null
  const f = await factsFor(r)
  const { blocked, at: t } = f
  const state = (candidateId: string, kind: PermissionKind) => {
    const p = r.permissions.find((x) => x.candidateId === candidateId && x.kind === kind)
    return {
      block: permissionBlock(r.permissions, candidateId, kind, r.briefVersion, t),
      source: p?.source ?? null,
      evidenceRef: p?.evidenceRef ?? null,
      decidedAt: p?.decidedAt?.toISOString() ?? null,
    }
  }
  return {
    r,
    t,
    editable: editable(r, f),
    owed: owed(r, f),
    entries: r.entries.map((e) => ({
      e,
      block: entryBlock(r, e, blocked, t),
      lost: isLost(r, e, f),
      missing: missingFrom(r, e, t),
      shortlist: state(e.candidateId, 'SHORTLIST'),
      introduction: state(e.candidateId, 'INTRODUCTION'),
    })),
  }
}

/** The next thing the desk owes on one order, most urgent first. */
export function nextAction(
  r: { status: string; assignedAdminId: string | null; dueAt: Date | null; shortlistSharedAt: Date | null },
  x: { waiting: number; lost: number; undecided: number; cards: number },
  at: Date,
): { text: string; tone: 'danger' | 'warning' | 'neutral' } {
  if (['CLOSED', 'CANCELLED'].includes(r.status)) return { text: 'Nothing to do', tone: 'neutral' }
  if (r.status === 'AWAITING_PAYMENT') return { text: 'Waiting for payment', tone: 'neutral' }
  if (!r.assignedAdminId) return { text: 'Claim this order', tone: 'warning' }
  if (WORKING.includes(r.status)) {
    if (r.dueAt && r.dueAt < at) return { text: 'Overdue. Deliver, or refund the fee', tone: 'danger' }
    if (x.waiting)
      return { text: `Chase ${x.waiting} ${x.waiting === 1 ? 'answer' : 'answers'}`, tone: 'warning' }
    return x.cards < SELECT_MIN
      ? { text: `Find ${SELECT_MIN - x.cards} more`, tone: 'neutral' }
      : { text: 'Finish and publish', tone: 'neutral' }
  }
  if (x.lost) return { text: `Replace ${x.lost} who dropped out`, tone: 'warning' }
  if (x.undecided) return { text: `Ask the company about ${x.undecided}`, tone: 'neutral' }
  return { text: 'Follow up on interviews', tone: 'neutral' }
}

export async function deskQueue() {
  await sweepSelect()
  const t = await now()
  const rows = await db.selectRequest.findMany({
    include: REQUEST_INCLUDE,
    orderBy: [{ dueAt: 'asc' }, { createdAt: 'asc' }],
  })
  const out: {
    r: SelectFull
    cards: number
    waiting: number
    lost: number
    undecided: number
    overdue: boolean
    next: ReturnType<typeof nextAction>
  }[] = []
  for (const r of rows) {
    const f = await factsFor(r)
    const x = {
      cards: r.entries.length,
      waiting: r.entries.filter(
        (e) =>
          !e.publishedAt &&
          ['NOT_ASKED', 'WAITING', 'EXPIRED', 'OLD_BRIEF'].includes(entryBlock(r, e, f.blocked, t) ?? ''),
      ).length,
      lost: owed(r, f),
      undecided: r.entries.filter((e) => e.publishedAt && e.decision === 'PENDING' && !isLost(r, e, f))
        .length,
    }
    const overdue = WORKING.includes(r.status) && !!r.dueAt && r.dueAt < t
    out.push({ r, ...x, overdue, next: nextAction(r, x, t) })
  }
  const order = (q: (typeof out)[number]) =>
    q.overdue ? 0 : WORKING.includes(q.r.status) ? 1 : q.r.status === 'SHORTLIST_READY' ? 2 : 3
  return { t, rows: out.sort((a, b) => order(a) - order(b)) }
}

// --- Money received outside the app (verified pilot only) ---------------------------------------------------

/**
 * Recording a real bank receipt belongs to a verified pilot. This build only has sample companies, so the
 * path stays shut while sample accounts are open, and a test checkout can never turn into pilot revenue.
 */
export const pilotOpen = () =>
  process.env.PILOT_OPERATIONS_ENABLED === 'true' && process.env.DEMO_LOGIN_ENABLED !== 'true'

export async function recordExternalPayment(
  adminId: string,
  id: string,
  v: { reference: string; currency: string; amountMinor: number; receivedOn: Date },
) {
  if (!pilotOpen()) return fail('PILOT_CLOSED', 'Real payments cannot be recorded in the sample workspace.')
  const r = await load(id)
  if (r.status !== 'AWAITING_PAYMENT' || !r.approvedAt)
    return fail('CONFLICT', 'Only an approved, unpaid order can be marked as paid.')
  const terms = json<SelectTerms | null>(r.terms, null)
  if (v.currency !== r.feeCurrency || v.amountMinor !== terms?.totalMinor)
    return fail('VALIDATION', 'The amount and currency must match the approved terms.')
  if (await db.externalPayment.count({ where: { reference: v.reference.trim() } }))
    return fail('CONFLICT', 'That reference is already recorded.')
  const start = r.approvedAt > v.receivedOn ? r.approvedAt : v.receivedOn
  const row = await db.$transaction(async (tx) => {
    const n = await tx.selectRequest.updateMany({
      where: { id, status: 'AWAITING_PAYMENT' },
      data: { status: 'SUBMITTED', kickoffAt: start, dueAt: addDays(start, terms.days) },
    })
    if (!n.count) return fail('CONFLICT', 'This order was paid a moment ago.')
    return tx.externalPayment.create({
      data: {
        requestId: id,
        reference: v.reference.trim(),
        currency: v.currency,
        amountMinor: v.amountMinor,
        receivedOn: v.receivedOn,
        recordedById: adminId,
      },
    })
  })
  await audit(adminId, 'select.external_payment', 'SELECT_REQUEST', id, undefined, {
    reference: row.reference,
  })
  return { id: row.id }
}
