import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { requestHumanReview } from '@/server/services/assessments'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const { note } = await body(
    req,
    z.object({ note: z.string().max(300, 'Keep the note under 300 characters.').optional() }),
  )
  return ok(await requestHumanReview(u.id, p.id, id, note))
})
