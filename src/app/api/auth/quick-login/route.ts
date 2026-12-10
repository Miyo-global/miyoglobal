import { z } from 'zod'
import { body, clientIp, ok, rateLimit, route } from '@/server/http'
import { setSessionCookie } from '@/server/auth/session'
import { safeNext, signInUser } from '@/server/services/auth'

const Schema = z.object({ userId: z.string().min(1), next: z.string().nullish() })

export const POST = route(async (req) => {
  const { userId, next } = await body(req, Schema)
  rateLimit(`login:${clientIp(req)}:${userId}`)
  const { user, redirectTo } = await signInUser(userId, 'quick')
  await setSessionCookie(user.id, user.role as 'CANDIDATE')
  return ok({ redirectTo: (user.onboardingStep === 'DONE' && safeNext(next, user.role)) || redirectTo })
})
