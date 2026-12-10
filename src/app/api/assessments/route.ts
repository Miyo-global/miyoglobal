import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { overview, startAssessment } from '@/server/services/assessments'

export const GET = route(async () => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  return ok(await overview(p.id))
})

export const POST = route(async (req) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const v = await body(
    req,
    z.object({
      type: z.enum(['EXAM', 'INTERVIEW']),
      skillId: z.string().optional(),
      consent: z.boolean().default(false),
      testLimitSec: z.number().int().min(5).max(600).optional(),
    }),
  )
  const a = await startAssessment(u.id, p.id, v)
  return ok({ id: a.id }, 201)
})
