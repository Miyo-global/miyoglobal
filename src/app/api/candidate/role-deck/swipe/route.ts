import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { candidateSwipe, undoCandidateSwipe } from '@/server/services/matching'

export const POST = route(async (req) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const v = await body(
    req,
    z.object({
      roleId: z.string().min(1),
      action: z.enum(['INTERESTED', 'NOT_FOR_ME']),
      shareDetails: z.boolean().optional(),
    }),
  )
  return ok(await candidateSwipe(u.id, p.id, v.roleId, v.action, v.shareDetails))
})

export const DELETE = route(async (req) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const v = await body(req, z.object({ roleId: z.string().min(1) }))
  return ok(await undoCandidateSwipe(u.id, p.id, v.roleId))
})
