import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { buildRoleDeck } from '@/server/services/matching'

export const GET = route(async () => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  if (p.visibility !== 'PUBLISHED') return ok([])
  return ok(await buildRoleDeck(p.id))
})
