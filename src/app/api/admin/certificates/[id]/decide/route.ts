import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { decideCertificate } from '@/server/services/admin'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('ADMIN')
  const v = await body(
    req,
    z.object({ decision: z.enum(['VERIFIED', 'REJECTED']), note: z.string().max(300).optional() }),
  )
  return ok(await decideCertificate(u.id, id, v.decision, v.note))
})
