import { z } from 'zod'
import { db } from '@/server/db'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { inviteMember } from '@/server/services/team'

export const GET = route(async () => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  return ok(
    await db.companyMember.findMany({
      where: { companyId: ctx.company.id },
      include: { user: { select: { fullName: true, email: true } } },
    }),
  )
})

export const POST = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const v = await body(
    req,
    z.object({
      email: z.string().email('Enter a work email.'),
      fullName: z.string().max(80).default(''),
      title: z.string().max(80).default(''),
    }),
  )
  return ok(await inviteMember(ctx, u.id, v.email, v.fullName, v.title), 201)
})
