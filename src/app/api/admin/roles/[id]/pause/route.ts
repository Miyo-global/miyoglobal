import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { adminPauseRole } from '@/server/services/roles'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('ADMIN')
  const { reason } = await body(req, z.object({ reason: z.string().max(300) }))
  return ok(await adminPauseRole(u.id, id, reason))
})
