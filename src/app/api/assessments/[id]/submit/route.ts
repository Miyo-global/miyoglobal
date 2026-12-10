import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { submitAssessment } from '@/server/services/assessments'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const v = await body(
    req,
    z.object({
      tabSwitches: z.number().int().min(0).default(0),
      pastes: z.number().int().min(0).default(0),
      fullscreenExits: z.number().int().min(0).default(0),
    }),
  )
  const a = await submitAssessment(p.id, id, v)
  return ok({ id: a.id, status: a.status, score: a.score })
})
