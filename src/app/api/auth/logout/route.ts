import { cookies } from 'next/headers'
import { ok, route } from '@/server/http'
import { clearSessionCookie, currentUser } from '@/server/auth/session'
import { SESSION_COOKIE, verifySession } from '@/server/auth/token'
import { rawDb } from '@/server/db'
import { track } from '@/server/events'

export const POST = route(async () => {
  const u = await currentUser()
  if (u) await track('auth_logout', {}, { userId: u.id, role: u.role })
  // A verified person's sign-out also ends the verified-account session the app session was issued for.
  const claims = await verifySession((await cookies()).get(SESSION_COOKIE)?.value)
  if (claims?.ws === 'LIVE') await rawDb.authSession.deleteMany({ where: { id: claims.sid } })
  await clearSessionCookie()
  return ok({ redirectTo: '/login' })
})
