import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { adjustLedger } from '@/server/services/admin'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('ADMIN')
  const v = await body(
    req,
    z.object({ delta: z.number().int(), bucket: z.enum(['PLAN', 'PURCHASED']), note: z.string().max(300) }),
  )
  return ok(await adjustLedger(u.id, id, v.delta, v.bucket, v.note), 201)
})
