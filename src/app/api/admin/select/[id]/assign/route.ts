import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { assignToMe } from '@/server/services/select'

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser('ADMIN')
  return ok(await assignToMe(u.id, id))
})
