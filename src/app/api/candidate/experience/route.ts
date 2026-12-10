import { ok, route, body } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { addExperience } from '@/server/services/profile'
import { ExperienceInput } from '@/lib/schemas/candidate'

export const POST = route(async (req) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  return ok(await addExperience(p.id, await body(req, ExperienceInput)), 201)
})
