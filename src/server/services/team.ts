import { randomUUID } from 'node:crypto'
import { db, rawDb } from '../db'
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
  let u = await db.user.findUnique({ where: { email: e } })
  if (u && u.role !== 'RECRUITER') fail('CONFLICT', 'That email belongs to a candidate or desk account.')
  if (!u && (await rawDb.user.count({ where: { email: e } })))
    fail('CONFLICT', 'That email is already in use outside the sample data.')
  if (!u)
    u = await db.user.create({
      data: {
        email: e,
        // Fixture-owned, so it stays inside the demo fence. It is not in the picker and cannot sign in.
        seedKey: `invited-${randomUUID()}`,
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
      status: 'ACTIVE',
    },
    update: {},
  })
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
