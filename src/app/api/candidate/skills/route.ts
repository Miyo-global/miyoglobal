import { ok, route, body } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { replaceSkills } from '@/server/services/profile'
import { SkillsInput } from '@/lib/schemas/candidate'

export const PUT = route(async (req) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  return ok(await replaceSkills(p.id, await body(req, SkillsInput)))
})
