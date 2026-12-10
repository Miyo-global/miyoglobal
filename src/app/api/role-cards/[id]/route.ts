import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { now } from '@/server/clock'
import { inrPerAed } from '@/server/settings'
import { CANDIDATE_INCLUDE } from '@/server/serializers/candidate'
import { ROLE_INCLUDE, roleCardView } from '@/server/services/matching'
import { fail } from '@/lib/errors'

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser()
  const r = await db.role.findUnique({ where: { id }, include: ROLE_INCLUDE })
  if (!r) return fail('NOT_FOUND', 'Role not found.')
  const c =
    u.role === 'CANDIDATE'
      ? await db.candidateProfile.findUnique({ where: { userId: u.id }, include: CANDIDATE_INCLUDE })
      : null
  return ok(await roleCardView(r, { candidate: c, at: await now(), rate: await inrPerAed() }))
})
