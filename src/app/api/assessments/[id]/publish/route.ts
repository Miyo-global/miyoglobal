import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { setPublished } from '@/server/services/assessments'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const { published } = await body(req, z.object({ published: z.boolean() }))
  return ok(await setPublished(u.id, p.id, id, published))
})
