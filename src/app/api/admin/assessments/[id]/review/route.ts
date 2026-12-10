import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { adminReview } from '@/server/services/assessments'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('ADMIN')
  const v = await body(
    req,
    z.object({
      action: z.enum(['CONFIRM', 'ADJUST']),
      newScore: z.number().int().min(0).max(100).optional(),
      note: z.string().max(500),
    }),
  )
  return ok(await adminReview(u.id, id, v.action, v.newScore, v.note))
})
