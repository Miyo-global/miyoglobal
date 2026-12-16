import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { accountSession, chooseIntent } from '@/server/accounts/auth'
import { fail } from '@/lib/errors'

export const POST = route(async (req) => {
  const s = await accountSession(req.headers)
  if (!s) return fail('UNAUTHENTICATED', 'Sign in to continue.')
  if (!s.user.emailVerified) fail('FORBIDDEN', 'Confirm your email address first.')
  const { intent } = await body(req, z.object({ intent: z.enum(['CANDIDATE', 'COMPANY']) }))
  if (!(await chooseIntent(s.user.id, intent)))
    fail('CONFLICT', 'You already chose how you use MIYO. Write to beta@miyoglobal.com to change it.')
  return ok({ intent })
})
