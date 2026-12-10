import { ok, route } from '@/server/http'
import { clearSessionCookie, currentUser } from '@/server/auth/session'
import { track } from '@/server/events'

export const POST = route(async () => {
  const u = await currentUser()
  if (u) await track('auth_logout', {}, { userId: u.id, role: u.role })
  await clearSessionCookie()
  return ok({ redirectTo: '/login' })
})
