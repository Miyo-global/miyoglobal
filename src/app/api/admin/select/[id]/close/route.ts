import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { closeSelect } from '@/server/services/select'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('ADMIN')
  const v = await body(
    req,
    z.object({ outcome: z.enum(['HIRED', 'NO_HIRE', 'CANCELLED']), refund: z.boolean() }),
  )
  return ok(await closeSelect(u.id, id, v.outcome, v.refund))
})
