import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { undoSwipe } from '@/server/services/matching'

export const POST = route<{ roleId: string }>(async (req, { roleId }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const { candidateId } = await body(req, z.object({ candidateId: z.string().min(1) }))
  return ok(await undoSwipe(ctx, u.id, roleId, candidateId))
})
