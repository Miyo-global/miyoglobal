import { randomUUID } from 'node:crypto'
import { db, rawDb } from '../db'
import { currentWorkspace } from '../workspace'
import { track } from '../events'
import { audit } from '../audit'
import { planFor } from './ledger'
import { emailDomain } from './auth'
import type { RecruiterCtx } from './company'
import { fail } from '@/lib/errors'

export async function inviteMember(
  ctx: RecruiterCtx,
  userId: string,
  email: string,
  fullName: string,
  title: string,
) {
  if (!ctx.canAdminBilling) fail('FORBIDDEN', 'Only the owner or an admin can invite people.')
  const e = email.trim().toLowerCase()
  if (emailDomain(e) !== ctx.company.domain)
    fail('VALIDATION', `Invites must use your company domain, like name@${ctx.company.domain}.`)
  const live = (await currentWorkspace()) === 'LIVE'
  let u = await db.user.findFirst({ where: { email: e } })
  if (u && u.role !== 'RECRUITER') fail('CONFLICT', 'That email belongs to a candidate or desk account.')
  if (!live && !u && (await rawDb.user.count({ where: { email: e } })))
    fail('CONFLICT', 'That email is already in use outside the sample data.')
  if (u && live && (await db.companyMember.count({ where: { userId: u.id, status: 'ACTIVE' } })))
    fail('CONFLICT', 'That person already works in another company on MIYO.')
  // Nobody joins a company without agreeing: someone who already signs in asks to join from their own account.
  if (u && live && u.authUserId)
    fail(
      'CONFLICT',
      'This person already has a MIYO account. Ask them to request to join your company from their account; you then approve it in Team.',
    )
  if (!u)
    u = await db.user.create({
      data: {
        email: e,
        // Sample: fixture-owned, so it stays inside the demo fence; not in the picker, cannot sign in.
        // Verified: a waiting record the invitee claims by confirming this exact address (bridge.ts).
        ...(live ? {} : { seedKey: `invited-${randomUUID()}` }),
        fullName: fullName.trim() || e.split('@')[0],
        role: 'RECRUITER',
        onboardingStep: 'DONE',
        country: ctx.company.country === 'AE' ? 'AE' : 'IN',
      },
    })
  else await db.user.update({ where: { id: u.id }, data: { onboardingStep: 'DONE' } })
  const m = await db.companyMember.upsert({
    where: { companyId_userId: { companyId: ctx.company.id, userId: u.id } },
    create: {
      companyId: ctx.company.id,
      userId: u.id,
      memberRole: 'HIRING_MANAGER',
      hasSeat: false,
      title: title.trim(),
      status: live ? 'INVITED' : 'ACTIVE',
    },
    update: {},
  })
  await audit(userId, 'team.invite', 'COMPANY_MEMBER', m.id, undefined, { email: e })
  await track('team_member_invited', {}, { userId, companyId: ctx.company.id })
  return m
}

export async function updateMember(
  ctx: RecruiterCtx,
  userId: string,
  memberId: string,
  input: { hasSeat?: boolean; memberRole?: 'ADMIN' | 'HIRING_MANAGER' },
) {
  if (!ctx.canAdminBilling) fail('FORBIDDEN', 'Only the owner or an admin can change seats.')
  const m = await db.companyMember.findFirst({ where: { id: memberId, companyId: ctx.company.id } })
  if (!m) return fail('NOT_FOUND', 'Member not found.')
  if (m.memberRole === 'OWNER' && input.hasSeat === false)
    fail('LAST_OWNER', 'The owner always keeps a seat.')
  if (input.hasSeat) {
    const plan = await planFor(ctx.company.id)
    const used = await db.companyMember.count({ where: { companyId: ctx.company.id, hasSeat: true } })
    if (plan.seats !== -1 && used >= plan.seats && !m.hasSeat)
      fail(
        'SEAT_LIMIT',
        `${plan.name} includes ${plan.seats} ${plan.seats === 1 ? 'seat' : 'seats'} and all are in use. Free one, or move to a bigger plan.`,
      )
  }
  const next = await db.companyMember.update({
    where: { id: memberId },
    data: {
      hasSeat: input.hasSeat ?? m.hasSeat,
      memberRole: m.memberRole === 'OWNER' ? 'OWNER' : (input.memberRole ?? m.memberRole),
    },
  })
  if (input.hasSeat !== undefined)
    await track('seat_assigned', { hasSeat: input.hasSeat }, { userId, companyId: ctx.company.id })
  await audit(
    userId,
    'team.update',
    'COMPANY_MEMBER',
    memberId,
    { hasSeat: m.hasSeat, memberRole: m.memberRole },
    { hasSeat: next.hasSeat, memberRole: next.memberRole },
  )
  return next
}

/** Owner or admin answers someone who asked to join. An email domain alone never makes anyone a member. */
export async function decideJoin(ctx: RecruiterCtx, userId: string, memberId: string, approve: boolean) {
  if (!ctx.canAdminBilling) fail('FORBIDDEN', 'Only the owner or an admin can answer join requests.')
  const m = await db.companyMember.findFirst({
    where: { id: memberId, companyId: ctx.company.id, status: 'REQUESTED' },
  })
  if (!m) return fail('NOT_FOUND', 'That request was answered already.')
  if (approve) {
    await db.companyMember.update({ where: { id: m.id }, data: { status: 'ACTIVE' } })
    await db.user.update({ where: { id: m.userId }, data: { onboardingStep: 'DONE' } })
  } else await db.companyMember.delete({ where: { id: m.id } })
  await audit(userId, approve ? 'team.join_approved' : 'team.join_declined', 'COMPANY_MEMBER', m.id)
  return { approved: approve }
}
