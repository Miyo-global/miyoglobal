import { db, json, type Tx, lockRow } from '../db'
import { now, addHours } from '../clock'
import { track } from '../events'
import { inrPerAed } from '../settings'
import { notifier, notifyMany } from '../adapters/notifications'
import { hash } from '../adapters/select'
import {
  CANDIDATE_INCLUDE,
  toCandidateView,
  visibleScores,
  type CandidateFull,
} from '../serializers/candidate'
import { refundUnlock, requestsThisMonth, spendUnlock, unlockBalance } from './ledger'
import { adminUserIds, memberUserIds, tierTooltip, type RecruiterCtx } from './company'
import { fitScore, type FitCandidate, type FitRole } from '@/lib/fit'
import { fail } from '@/lib/errors'
import { formatDateTime, zoneFor } from '@/lib/dates'
import { formatPayRange } from '@/lib/money'
import { reliabilityFrom } from '@/lib/reliability'
import type { Currency, PayBand, PayPeriod } from '@/lib/types'
import type { DeckCard, RoleCardView } from '@/lib/views'
import type { Prisma } from '@prisma/client'

export const ROLE_INCLUDE = {
  skills: { include: { skill: true } },
  company: true,
} satisfies Prisma.RoleInclude
export type RoleFull = Prisma.RoleGetPayload<{ include: typeof ROLE_INCLUDE }>

export function fitCandidate(c: CandidateFull, at: Date): FitCandidate {
  return {
    city: c.city,
    country: c.country,
    openToCountries: json<string[]>(c.openToCountries, []),
    workModes: json<string[]>(c.workModes, []),
    noticePeriodDays: c.noticePeriodDays,
    expectedPayMinor: c.expectedPayMinor,
    expectedPayCurrency: c.expectedPayCurrency as Currency,
    expectedPayPeriod: c.expectedPayPeriod as PayPeriod,
    skills: c.skills.map((s) => ({
      skillId: s.skillId,
      name: s.skill.name,
      level: s.level,
      verifiedBy: s.verifiedBy,
    })),
    scores: visibleScores(c, at).map((a) => ({ type: a.type, skillId: a.skillId, score: a.score ?? 0 })),
  }
}

export function fitRole(r: RoleFull): FitRole {
  return {
    city: r.city,
    country: r.country,
    workMode: r.workMode,
    noticeMaxDays: r.noticeMaxDays,
    payMaxMinor: r.payMaxMinor,
    payCurrency: r.payCurrency as Currency,
    payPeriod: r.payPeriod as PayPeriod,
    skills: r.skills.map((s) => ({
      skillId: s.skillId,
      name: s.skill.name,
      required: s.required,
      minLevel: s.minLevel,
    })),
  }
}

export function countryCompatible(
  c: { country: string; openToCountries: unknown },
  r: { country: string; workMode: string },
) {
  return (
    c.country === r.country ||
    json<string[]>(c.openToCountries, []).includes(r.country) ||
    r.workMode === 'REMOTE'
  )
}

export function payRangeFor(r: {
  payMinMinor: number
  payMaxMinor: number
  payCurrency: string
  payPeriod: string
}) {
  return formatPayRange(r.payMinMinor, r.payMaxMinor, r.payCurrency as Currency, r.payPeriod as PayPeriod)
}

const MODE: Record<string, string> = { ONSITE: 'onsite', HYBRID: 'hybrid', REMOTE: 'remote' }

export async function recomputeReliability(companyId: string, tx: Tx = db) {
  const t = await now()
  const accepted = await tx.match.findMany({
    where: { companyId, acceptedAt: { gte: addHours(t, -90 * 24), not: null } },
  })
  const company = await tx.company.findUniqueOrThrow({ where: { id: companyId } })
  const next = reliabilityFrom(accepted)
  if (next !== company.reliabilityScore) {
    await tx.company.update({ where: { id: companyId }, data: { reliabilityScore: next } })
    await track('reliability_changed', { from: company.reliabilityScore, to: next }, { companyId })
  }
  return next
}

export async function postSystem(
  matchId: string,
  body: string,
  tx: Tx = db,
  kind = 'SYSTEM',
  meta?: Prisma.InputJsonValue,
) {
  return tx.message.create({ data: { matchId, kind, body, meta, createdAt: await now() } })
}

export async function expireDueRecords() {
  const t = await now()
  const pending = await db.match.findMany({
    where: { status: 'REQUESTED', respondBy: { lt: t } },
    include: { role: true, company: true, candidate: true },
  })
  for (const m of pending) {
    const done = await db.match.updateMany({
      where: { id: m.id, status: 'REQUESTED' },
      data: { status: 'EXPIRED', expiredReason: 'CANDIDATE_NO_RESPONSE' },
    })
    if (!done.count) continue
    await refundUnlock(m, 'CANDIDATE_NO_RESPONSE')
    await notifyMany(await memberUserIds(m.companyId), 'MATCH_EXPIRED', {
      title: 'Request expired',
      body: `${m.candidate.firstName} ${m.candidate.lastName.slice(0, 1)}. didn't answer your request for ${m.role.title} in 48 hours. ${m.source === 'SELECT' ? 'The desk can suggest someone else.' : 'We returned the unlock.'}`,
      href: `/r/roles/${m.roleId}`,
    })
    await track('match_expired', { reason: 'CANDIDATE_NO_RESPONSE' }, { companyId: m.companyId })
  }
  const silent = await db.match.findMany({
    where: { status: 'ACTIVE', companyFirstReplyAt: null, companyReplyBy: { lt: t } },
    include: { company: true, role: true, candidate: true },
  })
  for (const m of silent) {
    const done = await db.match.updateMany({
      where: { id: m.id, status: 'ACTIVE', companyFirstReplyAt: null },
      data: { status: 'EXPIRED', expiredReason: 'COMPANY_NO_REPLY' },
    })
    if (!done.count) continue
    await postSystem(
      m.id,
      `This match expired because ${m.company.displayName} didn't reply within 48 hours.`,
    )
    await recomputeReliability(m.companyId)
    await notifier.notify(m.candidate.userId, 'MATCH_EXPIRED', {
      title: `${m.company.displayName} didn't reply`,
      body: `This match expired because ${m.company.displayName} didn't reply within 48 hours. Your profile stays live for other companies.`,
      href: `/c/matches/${m.id}`,
    })
    await track('match_expired', { reason: 'COMPANY_NO_REPLY' }, { companyId: m.companyId })
  }
  const soon = addHours(t, 12)
  const due = await db.match.findMany({
    where: { status: 'REQUESTED', respondBy: { gte: t, lt: soon } },
    include: { company: true, role: true, candidate: true },
  })
  for (const m of due) {
    await notifier.notify(m.candidate.userId, 'REPLY_DUE_SOON', {
      title: 'Request closes soon',
      body: `Reply to ${m.company.displayName} by ${formatDateTime(m.respondBy, zoneFor(m.candidate.country))}.`,
      href: `/c/matches/${m.id}`,
      dedupeKey: `due:${m.id}:cand`,
    })
  }
  const replyDue = await db.match.findMany({
    where: { status: 'ACTIVE', companyFirstReplyAt: null, companyReplyBy: { gte: t, lt: soon } },
    include: { company: true, candidate: true },
  })
  for (const m of replyDue) {
    await notifyMany(await memberUserIds(m.companyId), 'REPLY_DUE_SOON', {
      title: 'Reply due soon',
      body: `Send ${m.candidate.firstName} ${m.candidate.lastName} a first message by ${formatDateTime(m.companyReplyBy!, zoneFor(m.company.country))} to keep your Reliability score.`,
      href: `/r/matches/${m.id}`,
      dedupeKey: `due:${m.id}:co`,
    })
  }
}

export type DeckFilters = {
  minFit: number
  bands: PayBand[]
  verifiedOnly: boolean
  maxNotice: number | null
  cities: string[]
  hasInterview: boolean
  showPassed: boolean
  showShortlisted: boolean
}

export const DEFAULT_FILTERS: DeckFilters = {
  minFit: 0,
  bands: ['IN_BAND', 'STRETCH'],
  verifiedOnly: false,
  maxNotice: null,
  cities: [],
  hasInterview: false,
  showPassed: false,
  showShortlisted: false,
}

export async function companyCanSee(companyId: string) {
  return (await db.blockedCompany.findMany({ where: { companyId }, select: { candidateId: true } })).map(
    (b) => b.candidateId,
  )
}

export async function deckCardFor(
  c: CandidateFull,
  role: RoleFull,
  at: Date,
  rate: number,
  interested: boolean,
  sharesNow = false,
): Promise<DeckCard> {
  const view = toCandidateView(c, { revealed: false, at })
  const f = fitScore(fitCandidate(c, at), fitRole(role), rate)
  return { ...view, fit: { total: f.total, why: f.why, band: f.band }, interested, sharesNow }
}

export async function buildDeck(ctx: RecruiterCtx, roleId: string, filters: DeckFilters) {
  await expireDueRecords()
  const t = await now()
  const role = await db.role.findFirst({
    where: { id: roleId, companyId: ctx.company.id },
    include: ROLE_INCLUDE,
  })
  if (!role) return fail('NOT_FOUND', 'Role not found.')
  const [blocked, matched, swipes, interestedRows, rate] = await Promise.all([
    companyCanSee(ctx.company.id),
    db.match.findMany({ where: { roleId }, select: { candidateId: true } }),
    db.swipe.findMany({ where: { side: 'COMPANY', roleId } }),
    db.swipe.findMany({
      where: { side: 'CANDIDATE', roleId, action: 'INTERESTED' },
      select: { candidateId: true, shareConsentAt: true },
    }),
    inrPerAed(),
  ])
  const exclude = new Set([...blocked, ...matched.map((m) => m.candidateId)])
  for (const s of swipes) {
    if (s.action === 'PASS' && !filters.showPassed) exclude.add(s.candidateId)
    if (s.action === 'SHORTLIST' && !filters.showShortlisted) exclude.add(s.candidateId)
  }
  const interested = new Set(interestedRows.map((r) => r.candidateId))
  const shares = new Set(interestedRows.filter((r) => r.shareConsentAt).map((r) => r.candidateId))
  const pool = (
    await db.candidateProfile.findMany({ where: { visibility: 'PUBLISHED' }, include: CANDIDATE_INCLUDE })
  ).filter((c) => !exclude.has(c.id) && countryCompatible(c, role))
  const scored = await Promise.all(
    pool.map((c) =>
      deckCardFor(c, role, t, rate, interested.has(c.id), shares.has(c.id)).then((card) => ({ c, card })),
    ),
  )
  const kept = scored.filter(({ card, c }) => {
    if (card.fit.total < filters.minFit) return false
    if (!filters.bands.includes(card.fit.band)) return false
    if (filters.verifiedOnly && !card.skills.some((s) => s.verifiedBy !== 'NONE')) return false
    if (filters.maxNotice !== null && card.noticeDays > filters.maxNotice) return false
    if (filters.cities.length && !filters.cities.some((x) => x.toLowerCase() === c.city.toLowerCase()))
      return false
    if (filters.hasInterview && !card.scores.some((s) => s.type === 'INTERVIEW')) return false
    return true
  })
  const week = addHours(t, -7 * 24).getTime()
  const fortnight = addHours(t, -14 * 24).getTime()
  const ranked = kept
    .map(({ c, card }) => ({
      card,
      rank:
        card.fit.total +
        (card.interested ? 10 : 0) +
        (c.lastActiveAt.getTime() >= week ? 3 : 0) +
        (c.publishedAt && c.publishedAt.getTime() >= fortnight ? 2 : 0),
      tie: hash(role.id + c.id),
    }))
    .sort((a, b) => b.rank - a.rank || a.tie - b.tie)
    .map((x) => x.card)
  await track(
    'deck_loaded',
    { roleId, poolSize: pool.length, afterFilters: ranked.length },
    { companyId: ctx.company.id },
  )
  return {
    role,
    cards: ranked,
    hiddenByFilters: scored.length - ranked.length,
    cities: [...new Set(pool.map((c) => c.city))].sort(),
  }
}

export function requireSeat(ctx: RecruiterCtx) {
  if (!ctx.hasSeat) return fail('NO_SEAT', 'You need a seat to do that.')
}

export async function companySwipe(
  ctx: RecruiterCtx,
  userId: string,
  roleId: string,
  candidateId: string,
  action: 'PASS' | 'SHORTLIST',
) {
  const role = await db.role.findFirst({
    where: { id: roleId, companyId: ctx.company.id },
    include: ROLE_INCLUDE,
  })
  if (!role) return fail('NOT_FOUND', 'Role not found.')
  const c = await db.candidateProfile.findUnique({ where: { id: candidateId }, include: CANDIDATE_INCLUDE })
  const blocked = await db.blockedCompany.count({ where: { candidateId, companyId: ctx.company.id } })
  if (!c || blocked || c.visibility !== 'PUBLISHED' || c.user.status !== 'ACTIVE')
    return fail('CANDIDATE_UNAVAILABLE', 'This candidate is no longer visible.')
  const t = await now()
  const f = fitScore(fitCandidate(c, t), fitRole(role), await inrPerAed())
  const prev = await db.swipe.findUnique({
    where: { side_roleId_candidateId: { side: 'COMPANY', roleId, candidateId } },
  })
  if (prev?.action === 'REQUEST') return fail('ALREADY_REQUESTED', 'You already requested this candidate.')
  await db.swipe.upsert({
    where: { side_roleId_candidateId: { side: 'COMPANY', roleId, candidateId } },
    create: { side: 'COMPANY', roleId, candidateId, actorUserId: userId, action, fitScore: f.total },
    update: { action, actorUserId: userId, fitScore: f.total, previousAction: prev?.action ?? null },
  })
  await track(
    'deck_swipe',
    { action, fitScore: f.total, band: f.band },
    { userId, companyId: ctx.company.id },
  )
  return { action }
}

/** Takes back this person's own free decision on one candidate. Requests cost an unlock and are not undone. */
export async function undoSwipe(ctx: RecruiterCtx, userId: string, roleId: string, candidateId: string) {
  const last = await db.swipe.findFirst({
    where: {
      side: 'COMPANY',
      roleId,
      candidateId,
      actorUserId: userId,
      action: { in: ['PASS', 'SHORTLIST'] },
      role: { companyId: ctx.company.id },
    },
  })
  if (!last) return fail('CONFLICT', 'That decision cannot be undone any more.')
  if (last.previousAction)
    await db.swipe.update({
      where: { id: last.id },
      data: { action: last.previousAction, previousAction: null },
    })
  else await db.swipe.deleteMany({ where: { id: last.id } })
  await track('deck_undo', {}, { userId, companyId: ctx.company.id })
  return { candidateId }
}

export async function removeShortlist(ctx: RecruiterCtx, roleId: string, candidateId: string) {
  const role = await db.role.findFirst({ where: { id: roleId, companyId: ctx.company.id } })
  if (!role) return fail('NOT_FOUND', 'Role not found.')
  await db.swipe.deleteMany({ where: { side: 'COMPANY', roleId, candidateId, action: 'SHORTLIST' } })
}

async function activate(m: { id: string; companyId: string; candidateId: string; roleId: string }, tx: Tx) {
  const t = await now()
  const replyBy = addHours(t, 48)
  await tx.match.update({
    where: { id: m.id },
    data: { status: 'ACTIVE', stage: 'NEW', acceptedAt: t, companyReplyBy: replyBy },
  })
  const company = await tx.company.findUniqueOrThrow({ where: { id: m.companyId } })
  const zone = zoneFor(company.country)
  await tx.message.create({
    data: {
      matchId: m.id,
      kind: 'SYSTEM',
      body: `Match made on ${formatDateTime(t, zone)}. ${company.displayName} replies by ${formatDateTime(replyBy, zone)}.`,
      createdAt: t,
    },
  })
  await tx.pipelineEvent.create({ data: { matchId: m.id, toStage: 'NEW' } })
  return replyBy
}

export async function requestMatch(
  ctx: RecruiterCtx,
  userId: string,
  roleId: string,
  candidateId: string,
  note?: string,
) {
  await expireDueRecords()
  requireSeat(ctx)
  const company = ctx.company
  if (company.verificationStatus !== 'VERIFIED')
    fail('COMPANY_NOT_VERIFIED', 'Verify your company to request matches.')
  if (company.trustTier === 'BASIC' && (await requestsThisMonth(company.id)) >= 2)
    fail('BASIC_TIER_CAP', 'Basic companies can send 2 requests a month. Complete verification to send more.')
  const role = await db.role.findFirst({
    where: { id: roleId, companyId: company.id },
    include: ROLE_INCLUDE,
  })
  if (!role) return fail('NOT_FOUND', 'Role not found.')
  if (role.status !== 'OPEN') fail('ROLE_NOT_OPEN', 'Publish this role to request matches.')
  const c = await db.candidateProfile.findUnique({ where: { id: candidateId }, include: CANDIDATE_INCLUDE })
  const blocked = c
    ? await db.blockedCompany.findFirst({ where: { candidateId, companyId: company.id } })
    : null
  if (!c || c.visibility !== 'PUBLISHED' || blocked || c.user.deletedAt || c.user.status !== 'ACTIVE')
    return fail('CANDIDATE_UNAVAILABLE', 'This candidate is no longer visible.')
  if (await db.match.findUnique({ where: { roleId_candidateId: { roleId, candidateId } } }))
    fail('ALREADY_REQUESTED', 'You already requested this candidate for this role.')
  const t = await now()
  const f = fitScore(fitCandidate(c, t), fitRole(role), await inrPerAed())
  const interested = await db.swipe.findFirst({
    where: { side: 'CANDIDATE', roleId, candidateId, action: 'INTERESTED' },
  })
  // Interest alone never releases anything. The candidate must have agreed for this company and this role.
  const instant = !!interested?.shareConsentAt
  let result: { matchId: string; bucket: string; replyBy: Date | null }
  try {
    result = await db.$transaction(async (tx) => {
      // Take the company lock first: the match insert below also touches the company row (foreign key),
      // so locking later would let two parallel requests deadlock.
      await lockRow(tx, 'Company', company.id)
      const m = await tx.match.create({
        data: {
          roleId,
          companyId: company.id,
          candidateId,
          requestedById: userId,
          note: note?.trim() || null,
          requestSnapshot: {
            title: role.title,
            payMinMinor: role.payMinMinor,
            payMaxMinor: role.payMaxMinor,
            payCurrency: role.payCurrency,
            payPeriod: role.payPeriod,
          },
          source: 'DECK',
          status: 'REQUESTED',
          fitScore: f.total,
          requestedAt: t,
          respondBy: addHours(t, 48),
        },
      })
      const ledger = await spendUnlock(company.id, m.id, userId, tx)
      await tx.match.update({ where: { id: m.id }, data: { unlockLedgerId: ledger.id } })
      await tx.swipe.upsert({
        where: { side_roleId_candidateId: { side: 'COMPANY', roleId, candidateId } },
        create: {
          side: 'COMPANY',
          roleId,
          candidateId,
          actorUserId: userId,
          action: 'REQUEST',
          fitScore: f.total,
        },
        update: { action: 'REQUEST', actorUserId: userId, fitScore: f.total },
      })
      const replyBy = instant ? await activate(m, tx) : null
      return { matchId: m.id, bucket: ledger.bucket, replyBy }
    })
  } catch (e) {
    if (e instanceof Error && 'code' in e && (e as { code?: string }).code === 'P2002')
      return fail('ALREADY_REQUESTED', 'You already requested this candidate for this role.')
    throw e
  }
  const cz = zoneFor(c.country)
  const pay = payRangeFor(role)
  if (instant) {
    await notifier.notify(c.userId, 'MATCH_ACTIVE', {
      title: `${company.displayName} requested you`,
      body: `${company.displayName} requested you for ${role.title}. You said you were interested, so the chat is open.`,
      href: `/c/matches/${result.matchId}`,
    })
  } else {
    await notifier.notify(c.userId, 'MATCH_REQUESTED', {
      title: `${company.displayName} wants to talk`,
      body: `${company.displayName} wants to talk about ${role.title}, ${pay}, ${role.city} (${MODE[role.workMode] ?? role.workMode}). Accept by ${formatDateTime(addHours(t, 48), cz)} to share your name and contact.`,
      href: `/c/matches/${result.matchId}`,
    })
  }
  await track(
    'match_requested',
    { roleId, fitScore: f.total, instant, unlockBucket: result.bucket },
    { userId, companyId: company.id },
  )
  return {
    matchId: result.matchId,
    instant,
    respondBy: addHours(t, 48).toISOString(),
    unlocks: await unlockBalance(company.id),
  }
}

export async function withdrawRequest(ctx: RecruiterCtx, userId: string, matchId: string) {
  const m = await db.match.findFirst({
    where: { id: matchId, companyId: ctx.company.id, status: 'REQUESTED' },
    include: { candidate: true, role: true },
  })
  if (!m) return fail('MATCH_NOT_PENDING', 'This request is no longer pending.')
  await db.match.update({
    where: { id: m.id },
    data: { status: 'CLOSED', closedReason: 'COMPANY_WITHDREW', closedAt: await now() },
  })
  await notifier.notify(m.candidate.userId, 'MATCH_WITHDRAWN', {
    title: 'Request withdrawn',
    body: `${ctx.company.displayName}'s request for ${m.role.title} was withdrawn.`,
    href: '/c/matches',
  })
  await track('match_withdrawn', {}, { userId, companyId: ctx.company.id })
  return { status: 'CLOSED' }
}

export async function respondToMatch(
  userId: string,
  candidateId: string,
  matchId: string,
  decision: 'ACCEPT' | 'DECLINE',
  reason?: string,
) {
  await expireDueRecords()
  const m = await db.match.findFirst({
    where: { id: matchId, candidateId },
    include: { company: true, role: true, candidate: true },
  })
  if (!m) return fail('NOT_FOUND', 'Request not found.')
  if (m.status !== 'REQUESTED') {
    const z = zoneFor(m?.candidate.country)
    return fail(
      'MATCH_NOT_PENDING',
      m?.status === 'EXPIRED'
        ? `This request expired at ${formatDateTime(m.respondBy, z).split(', ')[1]}.`
        : 'This request is no longer pending.',
    )
  }
  const t = await now()
  if (decision === 'ACCEPT') {
    const replyBy = await db.$transaction((tx) => activate(m, tx))
    await notifyMany(await memberUserIds(m.companyId), 'MATCH_ACCEPTED', {
      title: `${m.candidate.firstName} ${m.candidate.lastName} accepted`,
      body: `${m.candidate.firstName} ${m.candidate.lastName} accepted. Send your first message by ${formatDateTime(replyBy, zoneFor(m.company.country))} to keep your Reliability score.`,
      href: `/r/matches/${m.id}`,
    })
  } else {
    await db.match.update({
      where: { id: m.id },
      data: { status: 'DECLINED', declinedAt: t, declineReason: reason?.trim() || null },
    })
    await notifyMany(await memberUserIds(m.companyId), 'MATCH_DECLINED', {
      title: `${m.candidate.firstName} ${m.candidate.lastName.slice(0, 1)}. declined`,
      body: `${m.candidate.firstName} ${m.candidate.lastName.slice(0, 1)}. declined your request for ${m.role.title}${reason ? `: ${reason}` : '.'}`,
      href: `/r/roles/${m.roleId}`,
    })
  }
  if (decision === 'DECLINE' && m.source === 'SELECT')
    await notifyMany(await adminUserIds(), 'SELECT_PERMISSION', {
      title: 'An introduction was declined',
      body: `${m.candidate.firstName} said no to ${m.company.displayName} for ${m.role.title}. The company is owed a replacement.`,
      href: '/admin/select',
      dedupeKey: `select-declined:${m.id}`,
    })
  await track(
    'match_responded',
    {
      decision,
      hoursToRespond: Math.round((t.getTime() - m.requestedAt.getTime()) / 36e5),
      reason: reason ?? null,
    },
    { userId, role: 'CANDIDATE' },
  )
  return { status: decision === 'ACCEPT' ? 'ACTIVE' : 'DECLINED' }
}

export async function roleCardView(
  r: RoleFull,
  opts: { candidate?: CandidateFull | null; at: Date; rate?: number },
): Promise<RoleCardView> {
  const checks = await db.verificationCheck.findMany({
    where: { case: { companyId: r.companyId, status: { in: ['AUTO_PASSED', 'APPROVED'] } } },
    orderBy: { checkedAt: 'desc' },
  })
  const mine = new Set(opts.candidate?.skills.map((s) => s.skillId) ?? [])
  const fit = opts.candidate ? fitScore(fitCandidate(opts.candidate, opts.at), fitRole(r), opts.rate) : null
  return {
    roleId: r.id,
    ref: r.ref,
    title: r.title,
    company: {
      id: r.company.id,
      name: r.company.displayName,
      monogram: r.company.logoMonogram,
      tier: r.company.trustTier,
      tierTooltip: tierTooltip(r.company.trustTier, checks),
      reliability: r.company.reliabilityScore,
    },
    city: r.city,
    country: r.country,
    workMode: r.workMode,
    payRange: payRangeFor(r),
    paidInNote: r.payCurrency === 'AED' && r.country === 'IN' ? 'Paid in AED' : null,
    skills: r.skills
      .sort((a, b) => Number(b.required) - Number(a.required))
      .map((s) => ({
        name: s.skill.name,
        required: s.required,
        minLevel: s.minLevel,
        mine: mine.has(s.skillId),
      })),
    noticeMaxDays: r.noticeMaxDays,
    summary: r.summary,
    employmentType: r.employmentType,
    responsibilities: json<string[]>(r.responsibilities, []),
    mustHaves: json<string[]>(r.mustHaves, []),
    niceToHaves: json<string[]>(r.niceToHaves, []),
    fit: fit ? { total: fit.total, why: fit.why, band: fit.band } : undefined,
  }
}

export async function buildRoleDeck(candidateId: string) {
  const t = await now()
  const c = await db.candidateProfile.findUniqueOrThrow({
    where: { id: candidateId },
    include: CANDIDATE_INCLUDE,
  })
  const [blocked, matched, swiped, rate] = await Promise.all([
    db.blockedCompany.findMany({ where: { candidateId }, select: { companyId: true } }),
    db.match.findMany({ where: { candidateId }, select: { roleId: true } }),
    db.swipe.findMany({ where: { side: 'CANDIDATE', candidateId }, select: { roleId: true } }),
    inrPerAed(),
  ])
  const skipCo = new Set(blocked.map((b) => b.companyId))
  const skipRole = new Set([...matched.map((m) => m.roleId), ...swiped.map((s) => s.roleId)])
  const roles = (
    await db.role.findMany({
      where: { status: 'OPEN', company: { verificationStatus: 'VERIFIED' } },
      include: ROLE_INCLUDE,
    })
  ).filter((r) => !skipCo.has(r.companyId) && !skipRole.has(r.id) && countryCompatible(c, r))
  const scored = roles
    .map((r) => {
      const f = fitScore(fitCandidate(c, t), fitRole(r), rate)
      const rank =
        f.total +
        (r.company.trustTier === 'TRUSTED' ? 5 : 0) +
        Math.max(-10, Math.min(10, (r.company.reliabilityScore ?? 80) - 80)) / 2
      return { r, rank }
    })
    .sort((a, b) => b.rank - a.rank)
    .slice(0, 20)
  return Promise.all(scored.map(({ r }) => roleCardView(r, { candidate: c, at: t, rate })))
}

export async function candidateSwipe(
  userId: string,
  candidateId: string,
  roleId: string,
  action: 'INTERESTED' | 'NOT_FOR_ME',
  shareDetails = false,
) {
  const role = await db.role.findFirst({ where: { id: roleId, status: 'OPEN' }, include: ROLE_INCLUDE })
  if (!role) return fail('ROLE_NOT_OPEN', 'This role is no longer open.')
  const c = await db.candidateProfile.findUniqueOrThrow({
    where: { id: candidateId },
    include: CANDIDATE_INCLUDE,
  })
  const t = await now()
  const f = fitScore(fitCandidate(c, t), fitRole(role), await inrPerAed())
  // Agreement to share covers this company and this role only, and goes away with the interest.
  const share = action === 'INTERESTED' && shareDetails ? t : null
  await db.swipe.upsert({
    where: { side_roleId_candidateId: { side: 'CANDIDATE', roleId, candidateId } },
    create: {
      side: 'CANDIDATE',
      roleId,
      candidateId,
      actorUserId: userId,
      action,
      fitScore: f.total,
      shareConsentAt: share,
    },
    update: { action, fitScore: f.total, shareConsentAt: share },
  })
  await track(
    'role_deck_swipe',
    { action, fitScore: f.total, shares: !!share },
    { userId, role: 'CANDIDATE' },
  )
  return { action }
}

/** Puts the last role back, or takes an interest back later. Nothing was sent, so this is always allowed. */
export async function undoCandidateSwipe(userId: string, candidateId: string, roleId: string) {
  const n = await db.swipe.deleteMany({ where: { side: 'CANDIDATE', roleId, candidateId } })
  if (n.count) await track('role_deck_undo', { roleId }, { userId, role: 'CANDIDATE' })
  return { undone: n.count > 0 }
}
