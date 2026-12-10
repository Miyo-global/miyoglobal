import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser, submitPitch } from '@/server/services/pitch'

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  return ok(await submitPitch(p.id, id, u.id))
})
