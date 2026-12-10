import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { duplicateRole } from '@/server/services/roles'

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  return ok(await duplicateRole(ctx, u.id, id))
})
