import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { resetOnboarding } from '@/server/services/admin'

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser('ADMIN')
  return ok(await resetOnboarding(u.id, id))
})
