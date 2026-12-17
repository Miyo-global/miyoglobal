import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { recordExternalPayment } from '@/server/services/select'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('ADMIN')
  const v = await body(
    req,
    z.object({
      reference: z.string().trim().min(4).max(80),
      currency: z.enum(['INR', 'AED']),
      amountMinor: z.number().int().positive(),
      receivedOn: z.coerce.date(),
      payerName: z.string().trim().max(120).optional(),
    }),
  )
  return ok(await recordExternalPayment(u.id, id, v), 201)
})
