import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'

export const GET = route(async () => {
  const u = await apiUser()
  const member =
    u.role === 'RECRUITER'
      ? await db.companyMember.findFirst({ where: { userId: u.id }, include: { company: true } })
      : null
  return ok({
    user: {
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      role: u.role,
      country: u.country,
      seedKey: u.seedKey,
    },
    company: member ? { id: member.company.id, displayName: member.company.displayName } : null,
    onboardingComplete: u.onboardingStep === 'DONE',
  })
})
