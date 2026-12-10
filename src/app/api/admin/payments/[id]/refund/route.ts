import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { refundPayment } from '@/server/services/billing'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('ADMIN')
  const { note } = await body(req, z.object({ note: z.string().max(300) }))
  return ok(await refundPayment(u.id, id, note))
})
