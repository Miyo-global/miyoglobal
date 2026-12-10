import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { undoSwipe } from '@/server/services/matching'

export const POST = route<{ roleId: string }>(async (_req, { roleId }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  return ok(await undoSwipe(ctx, u.id, roleId))
})
