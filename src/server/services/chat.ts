import { db, json, type Tx } from '../db'
import { now, addHours } from '../clock'
import { track } from '../events'
import { audit } from '../audit'
import { ats } from '../adapters/ats'
import { storage } from '../adapters/storage'
import { notifier, notifyMany } from '../adapters/notifications'
import { expireDueRecords, recomputeReliability } from './matching'
import { memberUserIds, recruiterContext } from './company'
import { fail } from '@/lib/errors'
import { formatSlot, formatDualTime, zoneFor, GST, IST } from '@/lib/dates'
import { STAGES, STAGE_LABEL, type Stage } from '@/lib/types'
import type { SessionUser } from '../auth/session'
import type { Prisma } from '@prisma/client'

export const MATCH_INCLUDE = {
  company: true,
  role: true,
  candidate: { include: { user: true } },
} satisfies Prisma.MatchInclude
export type MatchFull = Prisma.MatchGetPayload<{ include: typeof MATCH_INCLUDE }>

export type Side = 'COMPANY' | 'CANDIDATE' | 'DESK'

export async function matchForUser(
  user: SessionUser,
  matchId: string,
  opts: { allowRequested?: boolean } = {},
) {
  const m = await db.match.findUnique({ where: { id: matchId }, include: MATCH_INCLUDE })
  if (!m) return fail('NOT_FOUND', 'Match not found.')
  let side: Side
  if (user.role === 'CANDIDATE') {
    if (m.candidate.userId !== user.id) fail('NOT_FOUND', 'Match not found.')
    side = 'CANDIDATE'
  } else if (user.role === 'RECRUITER') {
    const ctx = await recruiterContext(user.id)
    if (!ctx || ctx.company.id !== m.companyId) fail('NOT_FOUND', 'Match not found.')
    side = 'COMPANY'
  } else {
    const report = await db.report.findFirst({
      where: {
        status: 'OPEN',
        OR: [{ targetId: m.id }, { targetId: m.companyId }, { targetId: m.candidateId }],
      },
    })
    if (m.source !== 'SELECT' && !report)
      fail('FORBIDDEN', 'The desk can open Select matches, or a match with an open report.')
    if (m.source !== 'SELECT') await audit(user.id, 'match.view_reported', 'MATCH', m.id)
    side = 'DESK'
  }
  if (!opts.allowRequested && side === 'COMPANY' && !m.acceptedAt)
    fail('FORBIDDEN', 'The chat opens when the candidate accepts.')
  return { m, side: side! }
}

function revealedForCompany(m: MatchFull) {
  return !!m.acceptedAt
}

export async function threadMessages(user: SessionUser, matchId: string, after?: string | null) {
  const { m, side } = await matchForUser(user, matchId)
  const where: Prisma.MessageWhereInput = { matchId, hiddenAt: null }
  if (after) {
    const pivot = await db.message.findUnique({ where: { id: after } })
    if (pivot)
      where.OR = [
        { createdAt: { gt: pivot.createdAt } },
        { createdAt: pivot.createdAt, id: { gt: pivot.id } },
      ]
  }
  const hiddenForMe = (
    await db.report.findMany({
      where: { reporterUserId: user.id, targetType: 'MESSAGE' },
      select: { targetId: true },
    })
  ).map((r) => r.targetId)
  const rows = await db.message.findMany({ where, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] })
  const t = await now()
  const mine =
    side === 'CANDIDATE'
      ? [m.candidate.userId]
      : side === 'COMPANY'
        ? await memberUserIds(m.companyId)
        : [user.id]
  const unread = rows.filter((x) => !x.readAt && x.senderUserId && !mine.includes(x.senderUserId))
  if (unread.length)
    await db.message.updateMany({ where: { id: { in: unread.map((x) => x.id) } }, data: { readAt: t } })
  const senders = Object.fromEntries(
    (
      await db.user.findMany({
        where: { id: { in: [...new Set(rows.map((r) => r.senderUserId).filter(Boolean) as string[])] } },
      })
    ).map((u) => [u.id, u]),
  )
  return rows
    .filter((x) => !hiddenForMe.includes(x.id))
    .map((x) => {
      const s = x.senderUserId ? senders[x.senderUserId] : null
      const fromDesk = s?.role === 'ADMIN'
      return {
        id: x.id,
        kind: x.kind,
        body: x.body,
        meta: json<Record<string, unknown> | null>(x.meta, null),
        videoUrl: x.videoKey ? storage.getSignedUrl(x.videoKey) : null,
        createdAt: x.createdAt.toISOString(),
        readAt: x.readAt?.toISOString() ?? null,
        mine: !!x.senderUserId && mine.includes(x.senderUserId),
        sender: s
          ? fromDesk
            ? `${s.fullName} · MIYO desk`
            : side === 'CANDIDATE' && !revealedForCompany(m)
              ? m.company.displayName
              : s.fullName
          : null,
      }
    })
}

export type ThreadMessage = Awaited<ReturnType<typeof threadMessages>>[number]

async function isCompanySide(user: SessionUser, m: MatchFull) {
  if (user.role === 'RECRUITER') return true
  return user.role === 'ADMIN' && m.source === 'SELECT'
}

export async function recordFirstReply(m: MatchFull, user: SessionUser, kind: string, tx: Tx = db) {
  if (
    !(await isCompanySide(user, m)) ||
    m.companyFirstReplyAt ||
    !['TEXT', 'VIDEO_QUESTION', 'INTERVIEW_PROPOSAL'].includes(kind)
  )
    return
  const t = await now()
  await tx.match.update({ where: { id: m.id }, data: { companyFirstReplyAt: t } })
  if (m.stage === 'NEW') {
    await tx.match.update({ where: { id: m.id }, data: { stage: 'CHATTING' } })
    await tx.pipelineEvent.create({
      data: { matchId: m.id, fromStage: 'NEW', toStage: 'CHATTING', byUserId: user.id },
    })
  }
  await track(
    'first_reply_sent',
    { hoursAfterAccept: m.acceptedAt ? Math.round((t.getTime() - m.acceptedAt.getTime()) / 36e5) : null },
    { userId: user.id, companyId: m.companyId },
  )
  await recomputeReliability(m.companyId, tx)
}

export async function sendMessage(
  user: SessionUser,
  matchId: string,
  input: {
    kind: 'TEXT' | 'VIDEO_QUESTION' | 'VIDEO_ANSWER'
    body?: string
    videoKey?: string | null
    meta?: Record<string, unknown>
  },
) {
  await expireDueRecords()
  const { m, side } = await matchForUser(user, matchId)
  if (m.status !== 'ACTIVE') fail('MATCH_CLOSED', 'This conversation is closed.')
  const body = (input.body ?? '').trim()
  if (body.length > 2000) fail('TOO_LONG', 'Messages can be up to 2,000 characters.')
  if (input.kind === 'TEXT' && !body) fail('VALIDATION', 'Write a message first.')
  if (input.kind === 'VIDEO_QUESTION') {
    if (side === 'CANDIDATE') fail('FORBIDDEN', 'Only the company can send video questions.')
    const ctx = side === 'COMPANY' ? await recruiterContext(user.id) : null
    if (side === 'COMPANY' && !ctx?.features.asyncQuestions)
      fail('PLAN_FEATURE', 'Video questions are on Growth and Team.')
    if ((await db.message.count({ where: { matchId, kind: 'VIDEO_QUESTION' } })) >= 2)
      fail('VIDEO_QUESTION_LIMIT', 'You can send up to 2 video questions per match.')
    if (!body || body.length > 200) fail('VALIDATION', 'Video questions can be up to 200 characters.')
  }
  if (input.kind === 'VIDEO_ANSWER' && side !== 'CANDIDATE')
    fail('FORBIDDEN', 'Only the candidate answers video questions.')
  const t = await now()
  const msg = await db.message.create({
    data: {
      matchId,
      senderUserId: user.id,
      kind: input.kind,
      body,
      videoKey: input.videoKey ?? null,
      meta: (input.meta as Prisma.InputJsonValue) ?? undefined,
      createdAt: t,
    },
  })
  await recordFirstReply(m, user, input.kind)
  const recent = await db.notification.findFirst({
    where: { kind: 'NEW_MESSAGE', href: { contains: matchId }, createdAt: { gte: addHours(t, -1 / 6) } },
  })
  if (!recent) {
    if (side === 'CANDIDATE') {
      await notifyMany(await memberUserIds(m.companyId), 'NEW_MESSAGE', {
        title: `${m.candidate.firstName} ${m.candidate.lastName} replied`,
        body: body.slice(0, 140) || 'Sent a video answer.',
        href: `/r/matches/${matchId}`,
      })
    } else {
      await notifier.notify(m.candidate.userId, 'NEW_MESSAGE', {
        title: `New message from ${m.company.displayName}`,
        body: body.slice(0, 140),
        href: `/c/matches/${matchId}`,
      })
    }
  }
  if (input.kind === 'VIDEO_QUESTION')
    await track('video_question_sent', {}, { userId: user.id, companyId: m.companyId })
  if (input.kind === 'VIDEO_ANSWER')
    await track(
      'video_answer_sent',
      { durationSec: (input.meta?.durationSec as number) ?? null },
      { userId: user.id },
    )
  await track(
    'message_sent',
    { kind: input.kind, side, matchStage: m.stage },
    { userId: user.id, companyId: m.companyId },
  )
  return { id: msg.id }
}

function modeWord(mode: string) {
  return mode === 'VIDEO' ? 'video call' : mode === 'PHONE' ? 'phone call' : 'onsite'
}

export function interviewLine(
  iv: { chosenSlot: Date | null; durationMin: number; mode: string; locationOrLink: string },
  primary: { tz: string; label: string },
  secondary?: { tz: string; label: string },
) {
  const when = iv.chosenSlot ? formatDualTime(iv.chosenSlot, primary, secondary) : ''
  const where = iv.locationOrLink
    ? iv.mode === 'ONSITE'
      ? ` Address: ${iv.locationOrLink}`
      : iv.mode === 'VIDEO'
        ? ` Link: ${iv.locationOrLink}`
        : ` Number: ${iv.locationOrLink}`
    : ''
  return `Interview confirmed: ${when}, ${iv.durationMin} min, ${modeWord(iv.mode)}.${where}`
}

export async function proposeInterview(
  user: SessionUser,
  matchId: string,
  input: {
    slots: string[]
    mode: 'VIDEO' | 'PHONE' | 'ONSITE'
    durationMin: 30 | 45 | 60
    locationOrLink: string
  },
) {
  const { m, side } = await matchForUser(user, matchId)
  if (side === 'CANDIDATE') fail('FORBIDDEN', 'Only the company proposes interviews.')
  if (side === 'COMPANY') {
    const ctx = await recruiterContext(user.id)
    if (!ctx?.hasSeat) fail('NO_SEAT', 'You need a seat to propose interviews.')
  }
  if (m.status !== 'ACTIVE') fail('MATCH_CLOSED', 'This conversation is closed.')
  const t = await now()
  const slots = [...new Set(input.slots)].map((s) => new Date(s))
  if (slots.length < 1 || slots.length > 3) fail('SLOT_INVALID', 'Offer 1 to 3 times.')
  if (slots.some((s) => isNaN(s.getTime()) || s < addHours(t, 2) || s > addHours(t, 30 * 24)))
    fail('SLOT_INVALID', 'Times must be at least 2 hours from now and within 30 days.')
  const iv = await db.interview.create({
    data: {
      matchId,
      proposedById: user.id,
      slots: slots.map((s) => s.toISOString()),
      mode: input.mode,
      durationMin: input.durationMin,
      locationOrLink: input.locationOrLink.trim(),
      timeZone: m.company.country === 'AE' ? 'Asia/Dubai' : 'Asia/Kolkata',
    },
  })
  await db.message.create({
    data: {
      matchId,
      senderUserId: user.id,
      kind: 'INTERVIEW_PROPOSAL',
      body: `Interview proposed: ${slots.length} ${slots.length === 1 ? 'time' : 'times'} to pick from.`,
      meta: { interviewId: iv.id },
      createdAt: t,
    },
  })
  await recordFirstReply(m, user, 'INTERVIEW_PROPOSAL')
  await notifier.notify(m.candidate.userId, 'INTERVIEW_PROPOSED', {
    title: `${m.company.displayName} proposed an interview`,
    body: `Pick a time for ${m.role.title}.`,
    href: `/c/matches/${matchId}`,
  })
  await track(
    'interview_proposed',
    { slots: slots.length, mode: input.mode },
    { userId: user.id, companyId: m.companyId },
  )
  return { interviewId: iv.id }
}

export async function pickSlot(user: SessionUser, interviewId: string, slot: string | null, note?: string) {
  const iv = await db.interview.findUnique({ where: { id: interviewId } })
  if (!iv) return fail('NOT_FOUND', 'Interview not found.')
  const { m, side } = await matchForUser(user, iv.matchId)
  if (side !== 'CANDIDATE') fail('FORBIDDEN', 'Only the candidate picks a time.')
  if (m.status !== 'ACTIVE') fail('MATCH_CLOSED', 'This conversation is closed.')
  if (iv.status !== 'PROPOSED') fail('CONFLICT', 'This interview is no longer open for picking.')
  const t = await now()
  if (!slot) {
    await db.interview.update({ where: { id: iv.id }, data: { status: 'CANCELLED' } })
    await db.message.create({
      data: {
        matchId: m.id,
        senderUserId: user.id,
        kind: 'TEXT',
        body: `None of these times work. ${note?.trim() ?? ''}`.trim(),
        createdAt: t,
      },
    })
    return { status: 'CANCELLED' }
  }
  const slots = json<string[]>(iv.slots, [])
  const chosen = slots.find((s) => new Date(s).getTime() === new Date(slot).getTime())
  if (!chosen) fail('SLOT_INVALID', 'Pick one of the offered times.')
  if (new Date(chosen!) <= t) fail('SLOT_INVALID', 'This time has passed.')
  // Two taps, or two tabs: only the first one books.
  const booked = await db.interview.updateMany({
    where: { id: iv.id, status: 'PROPOSED' },
    data: { chosenSlot: new Date(chosen!), status: 'CONFIRMED' },
  })
  if (!booked.count) fail('CONFLICT', 'This interview already has a time.')
  const fresh = await db.interview.findUniqueOrThrow({ where: { id: iv.id } })
  const cz = zoneFor(m.company.country)
  const other = cz.tz === IST.tz ? GST : IST
  const needsDual = m.candidate.country !== m.company.country
  await db.message.create({
    data: {
      matchId: m.id,
      kind: 'INTERVIEW_CONFIRMED',
      body: interviewLine(fresh, cz, needsDual ? other : undefined),
      meta: { interviewId: iv.id },
      createdAt: t,
    },
  })
  await moveStageInternal(m, 'INTERVIEW_SCHEDULED', user.id, null, { system: false })
  await notifyMany(await memberUserIds(m.companyId), 'INTERVIEW_CONFIRMED', {
    title: `${m.candidate.firstName} picked a time`,
    body: interviewLine(fresh, cz),
    href: `/r/matches/${m.id}`,
  })
  await track(
    'interview_confirmed',
    { hoursToPick: Math.round((t.getTime() - iv.createdAt.getTime()) / 36e5) },
    { userId: user.id, companyId: m.companyId },
  )
  return { status: 'CONFIRMED' }
}

export async function interviewOutcome(
  user: SessionUser,
  interviewId: string,
  input: { outcome: 'DONE' | 'NO_SHOW' | 'RESCHEDULE'; rating?: number; feedback?: string },
) {
  const iv = await db.interview.findUnique({ where: { id: interviewId } })
  if (!iv) return fail('NOT_FOUND', 'Interview not found.')
  const { m, side } = await matchForUser(user, iv.matchId)
  if (side === 'CANDIDATE') fail('FORBIDDEN', 'Only the company records interview outcomes.')
  const status = input.outcome === 'DONE' ? 'DONE' : input.outcome === 'NO_SHOW' ? 'NO_SHOW' : 'CANCELLED'
  await db.interview.update({
    where: { id: iv.id },
    data: { status, rating: input.rating ?? null, feedback: input.feedback?.trim() || null },
  })
  if (input.outcome === 'DONE' && ['CHATTING', 'INTERVIEW_SCHEDULED', 'NEW'].includes(m.stage))
    await moveStageInternal(m, 'INTERVIEWED', user.id, null, { system: false })
  await track('interview_outcome', { outcome: input.outcome }, { userId: user.id, companyId: m.companyId })
  return { status }
}

const CLOSE_LABEL: Record<string, string> = {
  NOT_A_FIT: 'Not a fit',
  ROLE_CLOSED: 'Role closed',
  NO_RESPONSE: 'No response',
  OTHER: 'Other',
}

async function moveStageInternal(
  m: MatchFull,
  to: Stage,
  byUserId: string | null,
  note: string | null,
  opts: { system?: boolean; reason?: string; startDate?: string; offeredPay?: string } = {},
) {
  if (m.stage === 'HIRED') fail('STAGE_LOCKED', 'A hired match cannot move.')
  const t = await now()
  // If the candidate withdrew a moment ago, their answer stands.
  const moved = await db.match.updateMany({
    where: { id: m.id, status: 'ACTIVE' },
    data: {
      stage: to,
      ...(to === 'CLOSED' ? { status: 'CLOSED', closedAt: t, closedReason: opts.reason ?? 'OTHER' } : {}),
    },
  })
  if (!moved.count) fail('MATCH_CLOSED', 'This conversation is closed.')
  await db.pipelineEvent.create({ data: { matchId: m.id, fromStage: m.stage, toStage: to, byUserId, note } })
  const hm = await db.user.findUnique({ where: { id: m.role.hiringManagerId } })
  const post = (body: string) =>
    db.message.create({ data: { matchId: m.id, kind: 'SYSTEM', body, createdAt: t } })
  if (to === 'OFFER')
    await post(
      `${m.company.displayName} moved you to Offer for ${m.role.title}. Expect details from ${hm?.fullName ?? 'the hiring manager'} here or by email.`,
    )
  if (to === 'INTERVIEW_SCHEDULED' && opts.system !== false)
    await post(`${m.company.displayName} moved you to Interview scheduled for ${m.role.title}.`)
  if (to === 'CLOSED') {
    const reason = opts.reason ?? 'OTHER'
    await post(
      `${m.company.displayName} closed this conversation: ${CLOSE_LABEL[reason] ?? 'Other'} for ${m.role.title}. Your profile stays live for other companies.`,
    )
    await notifier.notify(m.candidate.userId, 'MATCH_CLOSED', {
      title: `${m.company.displayName} closed the conversation`,
      body: `${CLOSE_LABEL[reason] ?? 'Other'} for ${m.role.title}. Your profile stays live for other companies.`,
      href: `/c/matches/${m.id}`,
    })
    await track('match_closed', { reason, side: 'COMPANY' }, { companyId: m.companyId })
  }
  if (to === 'HIRED') await markHired(m, byUserId, opts.startDate, opts.offeredPay)
  await track('pipeline_stage_changed', { from: m.stage, to }, { userId: byUserId, companyId: m.companyId })
  m.stage = to
}

export async function moveStage(
  user: SessionUser,
  matchId: string,
  input: { to: Stage; note?: string; reason?: string; startDate?: string; offeredPay?: string },
) {
  const { m, side } = await matchForUser(user, matchId)
  if (side === 'CANDIDATE') fail('FORBIDDEN', 'Only the company moves stages.')
  if (side === 'COMPANY') {
    const ctx = await recruiterContext(user.id)
    if (!ctx?.hasSeat) fail('NO_SEAT', 'You need a seat to move candidates between stages.')
  }
  if (m.status !== 'ACTIVE') fail('MATCH_CLOSED', 'This conversation is closed.')
  if (input.to === 'CLOSED' && !input.reason) fail('VALIDATION', 'Pick a reason to close.')
  if (!STAGES.includes(input.to as (typeof STAGES)[number]) && input.to !== 'CLOSED')
    fail('VALIDATION', 'Unknown stage.')
  await moveStageInternal(m, input.to, user.id, input.note ?? null, {
    reason: input.reason,
    startDate: input.startDate,
    offeredPay: input.offeredPay,
  })
  return { stage: input.to, label: STAGE_LABEL[input.to] }
}

export function hirePayload(
  m: MatchFull,
  pitch: { transcript: string; videoKey: string | null } | null,
  startDate?: string | null,
) {
  return {
    matchId: m.id,
    candidate: {
      fullName: `${m.candidate.firstName} ${m.candidate.lastName}`,
      email: m.candidate.user.email,
      phone: m.candidate.phone,
      currentTitle: m.candidate.currentTitle,
      skills: [] as string[],
    },
    requisitionRef: m.role.ref,
    fitScore: m.fitScore,
    transcript: pitch?.transcript ?? '',
    videoUrl: pitch?.videoKey ? storage.getSignedUrl(pitch.videoKey, 7 * 24 * 3600) : null,
    startDate: startDate ?? null,
    source: m.source,
  }
}

async function markHired(m: MatchFull, byUserId: string | null, startDate?: string, offeredPay?: string) {
  const t = await now()
  await db.match.update({
    where: { id: m.id },
    data: { status: 'HIRED', hiredStartDate: startDate ?? null, offeredPay: offeredPay ?? null },
  })
  const role = await db.role.update({ where: { id: m.roleId }, data: { hires: { increment: 1 } } })
  if (role.hires >= role.openings)
    await db.role.update({
      where: { id: role.id },
      data: { status: 'FILLED', closedAt: t, closeReason: 'Filled through MIYO' },
    })
  for (const r of await db.selectRequest.findMany({
    where: { status: { notIn: ['CLOSED', 'CANCELLED'] }, entries: { some: { matchId: m.id } } },
  })) {
    await db.selectRequest.update({
      where: { id: r.id },
      data: { outcome: 'HIRED', status: 'CLOSED', closedAt: t },
    })
    await track(
      'select_closed',
      { requestId: r.id, outcome: 'HIRED' },
      { companyId: r.companyId, once: r.id },
    )
  }
  const pitch = await db.pitch.findFirst({ where: { candidateId: m.candidateId, status: 'PUBLISHED' } })
  const skills = await db.candidateSkill.findMany({
    where: { candidateId: m.candidateId },
    include: { skill: true },
  })
  const payload = hirePayload(m, pitch, startDate)
  payload.candidate.skills = skills.map((s) => s.skill.name)
  const ts = Math.floor(t.getTime() / 1000)
  const sent = await ats.sendHire(payload, ts)
  await db.outboundWebhook.upsert({
    where: { matchId: m.id },
    create: {
      matchId: m.id,
      target: 'MIYO_ATS',
      payload,
      signature: sent.signature,
      timestamp: ts,
      status: sent.status,
      responseCode: sent.responseCode ?? null,
    },
    update: {},
  })
  await db.message.create({
    data: { matchId: m.id, kind: 'SYSTEM', body: 'Hired. Congratulations from the MIYO desk.', createdAt: t },
  })
  await notifier.notify(m.candidate.userId, 'HIRED', {
    title: 'Hired',
    body: `Hired. Congratulations from the MIYO desk. ${m.company.displayName}, ${m.role.title}.`,
    href: `/c/matches/${m.id}`,
  })
  if (byUserId) await audit(byUserId, 'match.hired', 'MATCH', m.id, undefined, { ref: m.role.ref })
  await track(
    'hire_recorded',
    {
      source: m.source,
      daysFromMatch: m.acceptedAt ? Math.round((t.getTime() - m.acceptedAt.getTime()) / 864e5) : null,
    },
    { userId: byUserId, companyId: m.companyId },
  )
  await track(
    'ats_webhook_created',
    { mode: process.env.ATS_WEBHOOK_MODE ?? 'mock' },
    { companyId: m.companyId },
  )
}

export async function withdraw(user: SessionUser, matchId: string, reason?: string) {
  const { m, side } = await matchForUser(user, matchId)
  if (side !== 'CANDIDATE') fail('FORBIDDEN', 'Only the candidate can withdraw.')
  if (!['ACTIVE', 'REQUESTED'].includes(m.status))
    fail('MATCH_CLOSED', 'This conversation is already closed.')
  const t = await now()
  await db.match.update({
    where: { id: m.id },
    data: {
      status: 'CLOSED',
      stage: m.status === 'ACTIVE' ? 'CLOSED' : m.stage,
      closedAt: t,
      closedReason: 'CANDIDATE_WITHDREW',
    },
  })
  await db.message.create({
    data: {
      matchId: m.id,
      kind: 'SYSTEM',
      body: `${m.candidate.firstName} withdrew from this role${reason ? `: ${reason}` : '.'} The chat is now read-only.`,
      createdAt: t,
    },
  })
  await notifyMany(await memberUserIds(m.companyId), 'MATCH_WITHDRAWN', {
    title: `${m.candidate.firstName} ${m.candidate.lastName} withdrew`,
    body: `${m.candidate.firstName} withdrew from ${m.role.title}.`,
    href: `/r/matches/${m.id}`,
  })
  await track('match_withdrawn', { side: 'CANDIDATE' }, { userId: user.id })
  return { status: 'CLOSED' }
}

export async function addNote(user: SessionUser, matchId: string, body: string) {
  const { side } = await matchForUser(user, matchId)
  if (side === 'CANDIDATE') fail('FORBIDDEN', 'Notes are private to the company.')
  if (!body.trim() || body.length > 1000) fail('VALIDATION', 'Notes can be up to 1,000 characters.')
  return db.matchNote.create({ data: { matchId, authorId: user.id, body: body.trim() } })
}

export async function createReport(
  user: SessionUser,
  input: {
    targetType: 'COMPANY' | 'CANDIDATE' | 'MESSAGE'
    targetId: string
    reason: 'SPAM' | 'FAKE_COMPANY' | 'INAPPROPRIATE' | 'OTHER'
    details?: string
    alsoBlock?: boolean
  },
) {
  const r = await db.report.create({
    data: {
      reporterUserId: user.id,
      targetType: input.targetType,
      targetId: input.targetId,
      reason: input.reason,
      details: input.details?.trim() || null,
    },
  })
  if (input.alsoBlock && user.role === 'CANDIDATE') {
    const p = await db.candidateProfile.findUnique({ where: { userId: user.id } })
    let companyId = input.targetType === 'COMPANY' ? input.targetId : null
    if (input.targetType === 'MESSAGE')
      companyId =
        (await db.message.findUnique({ where: { id: input.targetId }, include: { match: true } }))?.match
          .companyId ?? null
    if (p && companyId)
      await db.blockedCompany.upsert({
        where: { candidateId_companyId: { candidateId: p.id, companyId } },
        create: { candidateId: p.id, companyId },
        update: {},
      })
  }
  const admins = await db.user.findMany({ where: { role: 'ADMIN' } })
  await notifyMany(
    admins.map((a) => a.id),
    'REPORT_CREATED',
    {
      title: 'New report',
      body: `${input.reason.toLowerCase().replace('_', ' ')} report on a ${input.targetType.toLowerCase()}.`,
      href: '/admin/reports',
    },
  )
  await track('report_created', { targetType: input.targetType, reason: input.reason }, { userId: user.id })
  return r
}

export function icsFor(
  iv: { id: string; chosenSlot: Date; durationMin: number; mode: string; locationOrLink: string },
  title: string,
) {
  const f = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '')
  const end = new Date(iv.chosenSlot.getTime() + iv.durationMin * 60_000)
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MIYO Global//Beta//EN',
    'BEGIN:VEVENT',
    `UID:${iv.id}@beta.miyoglobal.com`,
    `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(iv.chosenSlot)}`,
    `DTEND:${f(end)}`,
    `SUMMARY:${title.replace(/[,;]/g, ' ')}`,
    `LOCATION:${iv.locationOrLink.replace(/[,;]/g, ' ')}`,
    `DESCRIPTION:${modeWord(iv.mode)} via MIYO`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}

export { formatSlot }

export async function interviewsFor(matchId: string) {
  const rows = await db.interview.findMany({ where: { matchId }, orderBy: { createdAt: 'asc' } })
  return Object.fromEntries(
    rows.map((iv) => [
      iv.id,
      {
        id: iv.id,
        slots: json<string[]>(iv.slots, []),
        status: iv.status,
        chosenSlot: iv.chosenSlot?.toISOString() ?? null,
        mode: iv.mode,
        durationMin: iv.durationMin,
        locationOrLink: iv.locationOrLink,
        rating: iv.rating,
        feedback: iv.feedback,
      },
    ]),
  )
}

export type InterviewView = Awaited<ReturnType<typeof interviewsFor>>[string]
