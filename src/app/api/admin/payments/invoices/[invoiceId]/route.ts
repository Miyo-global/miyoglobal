import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { cancelInvoice } from '@/server/services/pilot-payments'

/** Cancels an open pilot invoice. */
export const POST = route<{ invoiceId: string }>(async (req, { invoiceId }) => {
  const u = await apiUser('ADMIN')
  const v = await body(req, z.object({ reason: z.string().trim().min(3).max(500) }))
  return ok(await cancelInvoice(u.id, invoiceId, v.reason))
})
