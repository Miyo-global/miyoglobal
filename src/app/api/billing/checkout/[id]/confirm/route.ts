import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { confirmCheckout } from '@/server/services/billing'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const v = await body(
    req,
    z.object({
      method: z.enum(['CARD', 'UPI', 'BANK_TRANSFER']),
      card: z
        .object({
          number: z.string().max(30),
          expiry: z.string().max(7).optional(),
          cvc: z.string().max(4).optional(),
          name: z.string().max(80).optional(),
        })
        .optional(),
      vpa: z.string().max(80).optional(),
    }),
  )
  return ok(await confirmCheckout(ctx, u.id, id, v))
})
