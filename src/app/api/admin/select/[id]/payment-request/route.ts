import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { issueInvoice } from '@/server/services/pilot-payments'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('ADMIN')
  const v = await body(req, z.object({ dueInDays: z.number().int().min(1).max(60).optional() }))
  return ok(await issueInvoice(u.id, id, v), 201)
})
