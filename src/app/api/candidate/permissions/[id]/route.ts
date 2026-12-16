import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { answerPermission } from '@/server/services/select'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const { answer } = await body(req, z.object({ answer: z.enum(['GRANT', 'DECLINE', 'WITHDRAW']) }))
  return ok(await answerPermission(u.id, p.id, id, answer))
})
