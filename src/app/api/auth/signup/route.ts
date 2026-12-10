import { z } from 'zod'
import { body, clientIp, ok, rateLimit, route } from '@/server/http'
import { setSessionCookie } from '@/server/auth/session'
import { signUp } from '@/server/services/auth'

const Schema = z.object({
  email: z.string().trim().toLowerCase().email('Enter an email address, like name@company.com.'),
  fullName: z.string().trim().min(2, 'Enter your full name.').max(80),
  role: z.enum(['CANDIDATE', 'RECRUITER']),
})

export const POST = route(async (req) => {
  const input = await body(req, Schema)
  rateLimit(`signup:${clientIp(req)}`)
  const { user, redirectTo } = await signUp(input.email, input.fullName, input.role)
  await setSessionCookie(user.id, user.role as 'CANDIDATE')
  return ok({ redirectTo }, 201)
})
