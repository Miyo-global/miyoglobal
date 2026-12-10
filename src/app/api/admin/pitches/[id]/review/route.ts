import { z } from 'zod'
import { ok, route, body } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { reviewPitch } from '@/server/services/pitch'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('ADMIN')
  const { decision, note } = await body(
    req,
    z.object({
      decision: z.enum(['APPROVED', 'CHANGES_REQUESTED', 'REJECTED']),
      note: z.string().max(500).optional(),
    }),
  )
  return ok(await reviewPitch(u.id, id, decision, note))
})
