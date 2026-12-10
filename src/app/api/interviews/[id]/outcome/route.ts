import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { interviewOutcome } from '@/server/services/chat'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser()
  const v = await body(
    req,
    z.object({
      outcome: z.enum(['DONE', 'NO_SHOW', 'RESCHEDULE']),
      rating: z.number().int().min(1).max(5).optional(),
      feedback: z.string().max(1000).optional(),
    }),
  )
  return ok(await interviewOutcome(u, id, v))
})
