import { ok, route, body } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { deleteExperience, updateExperience } from '@/server/services/profile'
import { ExperienceInput } from '@/lib/schemas/candidate'

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  return ok(await updateExperience(p.id, id, await body(req, ExperienceInput)))
})

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  return ok(await deleteExperience(p.id, id))
})
