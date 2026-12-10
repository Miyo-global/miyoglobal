import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { createReport } from '@/server/services/chat'

export const POST = route(async (req) => {
  const u = await apiUser()
  const v = await body(
    req,
    z.object({
      targetType: z.enum(['COMPANY', 'CANDIDATE', 'MESSAGE']),
      targetId: z.string().min(1),
      reason: z.enum(['SPAM', 'FAKE_COMPANY', 'INAPPROPRIATE', 'OTHER']),
      details: z.string().max(1000).optional(),
      alsoBlock: z.boolean().optional(),
    }),
  )
  const r = await createReport(u, v)
  return ok({ id: r.id }, 201)
})
