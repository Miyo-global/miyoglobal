import { db } from '../db'
import { planFor } from './ledger'
import { openRoleLimit } from './roles'
import type { RecruiterCtx } from './company'

export async function roleFormContext(ctx: RecruiterCtx, roleId?: string) {
  const [catalog, members, plan] = await Promise.all([
    db.skill.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } }),
    db.companyMember.findMany({ where: { companyId: ctx.company.id }, include: { user: true } }),
    planFor(ctx.company.id),
  ])
  const lim = await openRoleLimit(ctx)
  const thisOpen = roleId ? (await db.role.findUnique({ where: { id: roleId } }))?.status === 'OPEN' : false
  let publishBlock: string | null = null
  if (ctx.company.verificationStatus !== 'VERIFIED') publishBlock = 'Verify your company to publish roles.'
  else if (!thisOpen && lim.limit !== -1 && lim.open >= lim.limit) {
    const next =
      plan.code === 'FREE'
        ? 'move to Growth for 3'
        : plan.code === 'GROWTH'
          ? 'move to Team for 10'
          : 'talk to us about Enterprise'
    publishBlock = `${plan.name} includes ${lim.limit} open ${lim.limit === 1 ? 'role' : 'roles'} and you have ${lim.open}. Close one, or ${next}.`
  }
  const canPublish =
    ctx.member.memberRole === 'OWNER' ||
    ctx.member.memberRole === 'ADMIN' ||
    (ctx.member.memberRole === 'HIRING_MANAGER' && ctx.hasSeat)
  return {
    publishChecks: {
      verified: ctx.company.verificationStatus === 'VERIFIED',
      canPublish,
      open: lim.open,
      limit: lim.limit,
      planName: plan.name,
      thisOpen,
    },
    catalog,
    members: members.map((m) => ({ id: m.userId, name: m.user.fullName })),
    company: {
      name: ctx.company.displayName,
      monogram: ctx.company.logoMonogram,
      tier: ctx.company.trustTier,
      reliability: ctx.company.reliabilityScore,
      verified: ctx.company.verificationStatus === 'VERIFIED',
    },
    asyncAllowed: !!ctx.features.asyncQuestions,
    publishBlock,
  }
}
