import { ok, route, body } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { loadCandidate, toCandidateView } from '@/server/serializers/candidate'
import { profileForUser } from '@/server/services/pitch'
import { patchBlock } from '@/server/services/profile'
import { PatchBlock } from '@/lib/schemas/candidate'
import { now } from '@/server/clock'

export const GET = route(async () => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const full = (await loadCandidate(p.id))!
  return ok({
    profile: toCandidateView(full, { revealed: true, self: true, at: await now() }),
    visibility: p.visibility,
    strength: p.profileStrength,
  })
})

export const PATCH = route(async (req) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  return ok(await patchBlock(p.id, u.id, await body(req, PatchBlock)))
})
