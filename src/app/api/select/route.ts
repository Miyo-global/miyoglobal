import { z } from 'zod'
import { db } from '@/server/db'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { createSelectRequest, sweepSelect } from '@/server/services/select'

export const GET = route(async () => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  await sweepSelect()
  return ok(
    await db.selectRequest.findMany({
      where: { companyId: ctx.company.id },
      include: { role: true },
      orderBy: { createdAt: 'desc' },
    }),
  )
})

export const POST = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const v = await body(
    req,
    z.object({
      roleId: z.string().min(1, 'Pick a role.'),
      brief: z.object({
        mustHaves: z.array(z.string().max(120)).max(6),
        dealBreakers: z.string().max(400).default(''),
        idealBackground: z.string().max(400, 'Keep this under 400 characters.').default(''),
        interviewAvailability: z.array(z.string().max(40)).max(6, 'Pick up to 6 slots.'),
        hiringManagerNotes: z.string().max(1000).default(''),
      }),
    }),
  )
  return ok(await createSelectRequest(ctx, u.id, v.roleId, v.brief), 201)
})
