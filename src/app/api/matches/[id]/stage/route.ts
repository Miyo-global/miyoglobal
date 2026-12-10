import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { moveStage } from '@/server/services/chat'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser()
  const v = await body(
    req,
    z.object({
      to: z.enum(['NEW', 'CHATTING', 'INTERVIEW_SCHEDULED', 'INTERVIEWED', 'OFFER', 'HIRED', 'CLOSED']),
      note: z.string().max(500).optional(),
      reason: z.enum(['NOT_A_FIT', 'ROLE_CLOSED', 'NO_RESPONSE', 'OTHER']).optional(),
      startDate: z.string().max(20).optional(),
      offeredPay: z.string().max(60).optional(),
    }),
  )
  return ok(await moveStage(u, id, v))
})
