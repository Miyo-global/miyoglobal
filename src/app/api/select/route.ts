import { z } from 'zod'
import { db } from '@/server/db'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { createSelectRequest, sweepSelect } from '@/server/services/select'
import { BriefInput } from '@/lib/schemas/select'

export const GET = route(async () => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  await sweepSelect()
  return ok(
    await db.selectRequest.findMany({
      where: { companyId: ctx.company.id },
      select: {
        id: true,
        status: true,
        dueAt: true,
        shortlistSharedAt: true,
        outcome: true,
        feeMinor: true,
        feeCurrency: true,
        createdAt: true,
        role: { select: { id: true, ref: true, title: true } },
      },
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
      brief: BriefInput,
      approved: z.boolean().default(false),
      quotedTotalMinor: z.number().int().nonnegative().default(0),
    }),
  )
  return ok(await createSelectRequest(ctx, u.id, v.roleId, v.brief, v), 201)
})
