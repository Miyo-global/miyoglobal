import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { publishShortlist } from '@/server/services/select'

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser('ADMIN')
  return ok(await publishShortlist(u.id, id))
})
