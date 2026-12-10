import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { loadOwnRole, roleCounts, updateRole } from '@/server/services/roles'
import { RoleInput } from '@/lib/schemas/role'

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const r = await loadOwnRole(ctx, id)
  return ok({ ...r, counts: await roleCounts(id) })
})

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  return ok(await updateRole(ctx, u.id, id, await body(req, RoleInput)))
})
