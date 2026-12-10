import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { revokeCompany } from '@/server/services/verification'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('ADMIN')
  const { reason } = await body(req, z.object({ reason: z.string().max(500) }))
  return ok(await revokeCompany(u.id, id, reason))
})
