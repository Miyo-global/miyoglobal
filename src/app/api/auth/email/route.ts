import { z } from 'zod'
import { db } from '@/server/db'
import { body, clientIp, ok, rateLimit, route } from '@/server/http'
import { setSessionCookie } from '@/server/auth/session'
import { demoLoginEnabled, safeNext, signInUser } from '@/server/services/auth'
import { fail } from '@/lib/errors'

const Schema = z.object({
  email: z.string().trim().toLowerCase().email('Enter an email address, like name@company.com.'),
  next: z.string().nullish(),
})

export const POST = route(async (req) => {
  const { email, next } = await body(req, Schema)
  if (!demoLoginEnabled()) fail('DEMO_LOGIN_DISABLED', 'Sign-in is closed on this build.')
  rateLimit(`login:${clientIp(req)}:${email}`)
  const u = await db.user.findUnique({ where: { email } })
  if (!u || u.deletedAt) return fail('NO_DEMO_ACCOUNT', 'No demo account uses that email.')
  const { user, redirectTo } = await signInUser(u.id, 'email')
  await setSessionCookie(user.id, user.role as 'CANDIDATE')
  return ok({ redirectTo: (user.onboardingStep === 'DONE' && safeNext(next, user.role)) || redirectTo })
})
