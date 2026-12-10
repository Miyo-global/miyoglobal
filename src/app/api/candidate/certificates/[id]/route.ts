import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { deleteCertificate } from '@/server/services/profile'

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  return ok(await deleteCertificate(p.id, id))
})
