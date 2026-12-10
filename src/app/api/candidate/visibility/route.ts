import { z } from 'zod'
import { ok, route, body } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser, setVisibility } from '@/server/services/pitch'

export const POST = route(async (req) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const { action } = await body(req, z.object({ action: z.enum(['pause', 'resume']) }))
  return ok(await setVisibility(p.id, action, u.id))
})
