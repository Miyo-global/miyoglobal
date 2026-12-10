import { randomBytes } from 'node:crypto'
import { db, json } from '../db'
import { now, addHours } from '../clock'
import { track } from '../events'
import { audit } from '../audit'
import { notifier } from '../adapters/notifications'
import { nextSeq } from '../settings'
import { planFor, refundUnlock } from './ledger'
import { postSystem, buildDeck, DEFAULT_FILTERS } from './matching'
import type { RecruiterCtx } from './company'
import { fail } from '@/lib/errors'
import { payToMinor, minorToInput } from '@/lib/money'
import { publishErrors, type RoleInputT } from '@/lib/schemas/role'
import type { Currency, PayPeriod } from '@/lib/types'

function toMinor(v: number, currency: Currency, period: PayPeriod) {
  if (currency === 'INR' && period === 'YEAR') return payToMinor(v, 'INR', 'LPA')
  return payToMinor(v, currency, 'MONTH')
}

function roleData(v: RoleInputT) {
  return {
    title: v.title,
    roleFamily: v.roleFamily,
    seniority: v.seniority,
    employmentType: v.employmentType,
    contractMonths: v.employmentType === 'CONTRACT' ? (v.contractMonths ?? null) : null,
    openings: v.openings,
    hiringManagerId: v.hiringManagerId,
    payCurrency: v.payCurrency,
    payPeriod: v.payPeriod,
    payMinMinor: toMinor(v.payMin, v.payCurrency, v.payPeriod),
    payMaxMinor: toMinor(v.payMax, v.payCurrency, v.payPeriod),
    city: v.city,
    country: v.country,
    workMode: v.workMode,
    noticeMaxDays: v.noticeMaxDays,
    summary: v.summary,
    responsibilities: v.responsibilities.filter(Boolean),
    mustHaves: v.mustHaves.filter(Boolean),
    niceToHaves: v.niceToHaves.filter(Boolean),
    asyncQuestions: v.asyncQuestions.filter(Boolean),
  }
}

function skillRows(v: RoleInputT) {
  const req = new Set(v.requiredSkills.map((s) => s.skillId))
  return [
    ...v.requiredSkills.map((s) => ({ skillId: s.skillId, required: true, minLevel: s.minLevel })),
    ...v.niceSkills.filter((id) => !req.has(id)).map((id) => ({ skillId: id, required: false, minLevel: 1 })),
  ]
}

export function roleToInput(
  r: { [k: string]: unknown } & {
    skills: { skillId: string; required: boolean; minLevel: number }[]
    payMinMinor: number
    payMaxMinor: number
    payCurrency: string
    payPeriod: string
  },
) {
  return {
    title: r.title as string,
    roleFamily: r.roleFamily as string,
    seniority: r.seniority as string,
    employmentType: r.employmentType as string,
    contractMonths: (r.contractMonths as number | null) ?? null,
    openings: r.openings as number,
    hiringManagerId: r.hiringManagerId as string,
    requiredSkills: r.skills
      .filter((s) => s.required)
      .map((s) => ({ skillId: s.skillId, minLevel: s.minLevel })),
    niceSkills: r.skills.filter((s) => !s.required).map((s) => s.skillId),
    payCurrency: r.payCurrency,
    payPeriod: r.payPeriod,
    payMin: minorToInput(r.payMinMinor, r.payCurrency as Currency, r.payPeriod as PayPeriod),
    payMax: minorToInput(r.payMaxMinor, r.payCurrency as Currency, r.payPeriod as PayPeriod),
    city: r.city as string,
    country: r.country as string,
    workMode: r.workMode as string,
    noticeMaxDays: r.noticeMaxDays as number,
    summary: r.summary as string,
    responsibilities: json<string[]>(r.responsibilities, []),
    mustHaves: json<string[]>(r.mustHaves, []),
    niceToHaves: json<string[]>(r.niceToHaves, []),
    asyncQuestions: json<string[]>(r.asyncQuestions, []),
  }
}

async function checkHm(ctx: RecruiterCtx, hmId: string) {
  const m = await db.companyMember.findFirst({ where: { companyId: ctx.company.id, userId: hmId } })
  if (!m) fail('VALIDATION', 'Pick a hiring manager from your team.')
}

function checkAsync(ctx: RecruiterCtx, v: RoleInputT) {
  if (v.asyncQuestions.filter(Boolean).length && !ctx.features.asyncQuestions)
    fail('PLAN_FEATURE', 'Async video questions are on Growth and Team.')
}

export async function createRole(ctx: RecruiterCtx, userId: string, v: RoleInputT) {
  await checkHm(ctx, v.hiringManagerId)
  checkAsync(ctx, v)
  const role = await db.$transaction(async (tx) => {
    const n = await nextSeq('role_ref_seq', tx)
    return tx.role.create({
      data: {
        ...roleData(v),
        companyId: ctx.company.id,
        createdById: userId,
        ref: `MG-${String(n).padStart(4, '0')}`,
        status: 'DRAFT',
        skills: { create: skillRows(v) },
      },
    })
  })
  await audit(userId, 'role.create', 'ROLE', role.id, undefined, { ref: role.ref, title: role.title })
  await track('role_created', { roleFamily: v.roleFamily }, { userId, companyId: ctx.company.id })
  await track('role_saved_draft', {}, { userId, companyId: ctx.company.id })
  return role
}

export async function loadOwnRole(ctx: RecruiterCtx, roleId: string) {
  const r = await db.role.findFirst({
    where: { id: roleId, companyId: ctx.company.id },
    include: { skills: { include: { skill: true } } },
  })
  if (!r) return fail('NOT_FOUND', 'Role not found.')
  return r
}

export async function updateRole(ctx: RecruiterCtx, userId: string, roleId: string, v: RoleInputT) {
  const r = await loadOwnRole(ctx, roleId)
  if (r.adminPauseReason) fail('FORBIDDEN', `The MIYO desk paused this role: ${r.adminPauseReason}`)
  await checkHm(ctx, v.hiringManagerId)
  checkAsync(ctx, v)
  const data = roleData(v)
  const changed = (Object.keys(data) as (keyof typeof data)[]).filter(
    (k) => JSON.stringify(data[k]) !== JSON.stringify(r[k as keyof typeof r]),
  )
  const oldSkills = JSON.stringify(r.skills.map((s) => [s.skillId, s.required, s.minLevel]).sort())
  const newSkills = JSON.stringify(
    skillRows(v)
      .map((s) => [s.skillId, s.required, s.minLevel])
      .sort(),
  )
  if (oldSkills !== newSkills) changed.push('skills' as never)
  await db.$transaction([
    db.roleSkill.deleteMany({ where: { roleId } }),
    db.role.update({ where: { id: roleId }, data: { ...data, skills: { create: skillRows(v) } } }),
  ])
  if (r.hiringManagerId !== v.hiringManagerId) {
    for (const uid of [r.hiringManagerId, v.hiringManagerId])
      await notifier.notify(uid, 'ROLE_HM_CHANGED', {
        title: `Hiring manager changed for ${r.ref}`,
        body: `${v.title} has a new hiring manager.`,
        href: `/r/roles/${roleId}`,
      })
  }
  const rerank =
    r.status === 'OPEN' &&
    changed.some((k) =>
      [
        'payMinMinor',
        'payMaxMinor',
        'payCurrency',
        'payPeriod',
        'city',
        'country',
        'workMode',
        'skills',
        'noticeMaxDays',
      ].includes(k as string),
    )
  let affected: string[] = []
  if (r.status === 'OPEN' && data.payMaxMinor < r.payMaxMinor) {
    const pending = await db.match.findMany({
      where: { roleId, status: 'REQUESTED' },
      include: { candidate: true },
    })
    affected = pending
      .filter((m) => m.candidate.expectedPayMinor > data.payMaxMinor)
      .map((m) => `${m.candidate.firstName} ${m.candidate.lastName.slice(0, 1)}.`)
  }
  await audit(userId, 'role.edit', 'ROLE', roleId, undefined, { fields: changed })
  await track(
    'role_edited',
    { fields: changed, wasOpen: r.status === 'OPEN' },
    { userId, companyId: ctx.company.id },
  )
  return { rerank, affected, changed }
}

export async function publishRole(ctx: RecruiterCtx, userId: string, roleId: string) {
  const r = await loadOwnRole(ctx, roleId)
  const blocked = async (reason: string) =>
    track('role_publish_blocked', { reason }, { userId, companyId: ctx.company.id })
  if (!(
    ctx.member.memberRole === 'OWNER' ||
    ctx.member.memberRole === 'ADMIN' ||
    (ctx.member.memberRole === 'HIRING_MANAGER' && ctx.hasSeat)
  )) {
    await blocked('NO_SEAT')
    fail('NO_SEAT', 'Ask the company owner for a seat to publish roles.')
  }
  if (ctx.company.verificationStatus !== 'VERIFIED') {
    await blocked('COMPANY_NOT_VERIFIED')
    fail('COMPANY_NOT_VERIFIED', 'Verify your company to publish roles.')
  }
  if (r.adminPauseReason) fail('FORBIDDEN', `The MIYO desk paused this role: ${r.adminPauseReason}`)
  const input = roleToInput(r)
  const errors = publishErrors(input)
  if (Object.keys(errors).length) {
    await blocked('VALIDATION')
    fail('VALIDATION', Object.values(errors)[0], { fields: errors })
  }
  const plan = await planFor(ctx.company.id)
  const limit = ctx.company.trustTier === 'BASIC' ? 1 : plan.openRoles
  const open = await db.role.count({
    where: { companyId: ctx.company.id, status: 'OPEN', id: { not: roleId } },
  })
  if (limit !== -1 && open >= limit) {
    await blocked('OPEN_ROLE_LIMIT')
    const next =
      plan.code === 'FREE'
        ? 'move to Growth for 3'
        : plan.code === 'GROWTH'
          ? 'move to Team for 10'
          : 'talk to us about Enterprise'
    fail(
      'OPEN_ROLE_LIMIT',
      `${plan.name} includes ${limit} open ${limit === 1 ? 'role' : 'roles'} and you have ${open}. Close one, or ${next}.`,
      { limit, plan: plan.code },
    )
  }
  const t = await now()
  await db.role.update({
    where: { id: roleId },
    data: { status: 'OPEN', publishedAt: r.publishedAt ?? t, closedAt: null, closeReason: null },
  })
  await audit(userId, 'role.publish', 'ROLE', roleId)
  await track(
    'role_published',
    { roleFamily: r.roleFamily, seniority: r.seniority, payCurrency: r.payCurrency, country: r.country },
    { userId, companyId: ctx.company.id },
  )
  return { status: 'OPEN' }
}

export async function pauseRole(ctx: RecruiterCtx, userId: string, roleId: string, resume = false) {
  const r = await loadOwnRole(ctx, roleId)
  if (resume) return publishRole(ctx, userId, roleId)
  if (r.status !== 'OPEN') fail('CONFLICT', 'Only an open role can be paused.')
  await db.role.update({ where: { id: roleId }, data: { status: 'PAUSED' } })
  await audit(userId, 'role.pause', 'ROLE', roleId)
  await track('role_paused', {}, { userId, companyId: ctx.company.id })
  return { status: 'PAUSED' }
}

export async function closeRole(
  ctx: RecruiterCtx | null,
  userId: string,
  roleId: string,
  reason: string,
  companyName?: string,
) {
  const r = ctx
    ? await loadOwnRole(ctx, roleId)
    : await db.role.findUniqueOrThrow({
        where: { id: roleId },
        include: { skills: { include: { skill: true } } },
      })
  const co = companyName ?? ctx?.company.displayName ?? ''
  const t = await now()
  await db.role.update({
    where: { id: roleId },
    data: { status: 'CLOSED', closedAt: t, closeReason: reason },
  })
  const pending = await db.match.findMany({
    where: { roleId, status: 'REQUESTED' },
    include: { candidate: true },
  })
  for (const m of pending) {
    await db.match.update({
      where: { id: m.id },
      data: { status: 'CLOSED', closedReason: 'ROLE_CLOSED', closedAt: t },
    })
    await refundUnlock(m, 'ROLE_CLOSED')
    await notifier.notify(m.candidate.userId, 'MATCH_WITHDRAWN', {
      title: 'Request withdrawn',
      body: `${co} closed ${r.title}, so its request was withdrawn.`,
      href: '/c/matches',
    })
  }
  for (const m of await db.match.findMany({ where: { roleId, status: 'ACTIVE' } }))
    await postSystem(m.id, `${co} closed this role: ${reason}.`)
  await db.selectRequest.updateMany({
    where: { roleId, status: { in: ['AWAITING_PAYMENT', 'SUBMITTED', 'IN_PROGRESS'] } },
    data: { status: 'CANCELLED', outcome: 'CANCELLED', closedAt: t },
  })
  await audit(userId, 'role.close', 'ROLE', roleId, undefined, { reason })
  await track(
    'role_closed',
    { reason, daysOpen: r.publishedAt ? Math.round((t.getTime() - r.publishedAt.getTime()) / 864e5) : 0 },
    { userId },
  )
  return { status: 'CLOSED', withdrawn: pending.length }
}

export async function duplicateRole(ctx: RecruiterCtx, userId: string, roleId: string) {
  const r = await loadOwnRole(ctx, roleId)
  const input = roleToInput(r) as unknown as RoleInputT
  return createRole(ctx, userId, {
    ...input,
    title: `${r.title} (copy)`.slice(0, 70),
    asyncQuestions: ctx.features.asyncQuestions ? input.asyncQuestions : [],
  })
}

export async function roleCounts(roleId: string) {
  const [shortlisted, requested, matched, hired] = await Promise.all([
    db.swipe.count({ where: { side: 'COMPANY', roleId, action: 'SHORTLIST' } }),
    db.match.count({ where: { roleId } }),
    db.match.count({ where: { roleId, acceptedAt: { not: null } } }),
    db.match.count({ where: { roleId, status: 'HIRED' } }),
  ])
  return { shortlisted, requested, matched, hired }
}

export async function inDeckCount(ctx: RecruiterCtx, roleId: string) {
  const d = await buildDeck(ctx, roleId, DEFAULT_FILTERS)
  return d.cards.length
}

export async function createShareLink(
  ctx: RecruiterCtx,
  userId: string,
  roleId: string,
  candidateId: string,
) {
  if (!ctx.features.shareLinks) fail('PLAN_FEATURE', 'Share links are on Growth and Team.')
  await loadOwnRole(ctx, roleId)
  const c = await db.candidateProfile.findUnique({ where: { id: candidateId } })
  if (!c || !['PUBLISHED', 'PAUSED'].includes(c.visibility))
    fail('CANDIDATE_UNAVAILABLE', 'This candidate is no longer visible.')
  const link = await db.shareLink.create({
    data: {
      token: randomBytes(24).toString('base64url').slice(0, 32),
      roleId,
      candidateId,
      createdById: userId,
      expiresAt: addHours(await now(), 7 * 24),
    },
  })
  await track('share_link_created', {}, { userId, companyId: ctx.company.id })
  return { ...link, url: `${process.env.NEXT_PUBLIC_SITE_URL ?? ''}/share/${link.token}` }
}

export async function revokeShareLink(ctx: RecruiterCtx, userId: string, id: string) {
  const l = await db.shareLink.findFirst({ where: { id, role: { companyId: ctx.company.id } } })
  if (!l) return fail('NOT_FOUND', 'Link not found.')
  await db.shareLink.update({ where: { id }, data: { revokedAt: await now() } })
  await track('share_link_revoked', {}, { userId, companyId: ctx.company.id })
  return { revoked: true }
}

export async function adminPauseRole(adminId: string, roleId: string, reason: string) {
  if (!reason.trim()) fail('NOTE_REQUIRED', 'Give a reason. The company will see it.')
  const r = await db.role.findUniqueOrThrow({ where: { id: roleId } })
  await db.role.update({ where: { id: roleId }, data: { status: 'PAUSED', adminPauseReason: reason.trim() } })
  const owner = await db.companyMember.findFirst({ where: { companyId: r.companyId, memberRole: 'OWNER' } })
  if (owner)
    await notifier.notify(owner.userId, 'ROLE_PAUSED_BY_DESK', {
      title: `${r.ref} paused by the MIYO desk`,
      body: `${r.title} was paused: ${reason.trim()}`,
      href: `/r/roles/${roleId}`,
    })
  await audit(adminId, 'role.admin_pause', 'ROLE', roleId, { status: r.status }, { status: 'PAUSED', reason })
  return { status: 'PAUSED' }
}

export async function openRoleLimit(ctx: RecruiterCtx) {
  const plan = await planFor(ctx.company.id)
  const open = await db.role.count({ where: { companyId: ctx.company.id, status: 'OPEN' } })
  return { open, limit: ctx.company.trustTier === 'BASIC' ? 1 : plan.openRoles, planName: plan.name }
}
