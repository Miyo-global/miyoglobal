import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { recordRefund, reverseExternalPayment } from '@/server/services/pilot-payments'

const Schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('REVERSE'), reason: z.string().trim().min(3).max(500) }),
  z.object({
    action: z.literal('REFUND'),
    amountMinor: z.number().int().positive(),
    reference: z.string().trim().min(4).max(80),
    reason: z.string().trim().min(3).max(500),
  }),
])

export const POST = route<{ paymentId: string }>(async (req, { paymentId }) => {
  const u = await apiUser('ADMIN')
  const v = await body(req, Schema)
  return ok(
    v.action === 'REVERSE'
      ? await reverseExternalPayment(u.id, paymentId, v)
      : await recordRefund(u.id, paymentId, v),
  )
})
