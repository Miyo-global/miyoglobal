import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { markPaid } from '@/server/services/billing'

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser('ADMIN')
  return ok(await markPaid(u.id, id))
})
