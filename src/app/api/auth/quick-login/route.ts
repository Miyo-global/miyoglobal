import { z } from 'zod'
import { body, clientIp, ok, rateLimit, route } from '@/server/http'
import { setSessionCookie } from '@/server/auth/session'
import { safeNext, signInPersona } from '@/server/services/auth'

const Schema = z.object({ seedKey: z.string().min(1).max(60), next: z.string().nullish() })

export const POST = route(async (req) => {
  const { seedKey, next } = await body(req, Schema)
  rateLimit(`login:${clientIp(req)}:${seedKey}`, 30)
  const { user, redirectTo } = await signInPersona(seedKey)
  await setSessionCookie(user.id, user.role as 'CANDIDATE')
  // Someone who still has setup to finish keeps the page they wanted for afterwards.
  const target = safeNext(next, user.role)
  const intended = !target
    ? redirectTo
    : user.onboardingStep === 'DONE'
      ? target
      : `${redirectTo}${redirectTo === '/onboarding' ? `?next=${encodeURIComponent(target)}` : ''}`
  return ok({ redirectTo: intended })
})
