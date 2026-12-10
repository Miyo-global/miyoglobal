import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { companySwipe, removeShortlist } from '@/server/services/matching'

export const POST = route<{ roleId: string }>(async (req, { roleId }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const { candidateId, action } = await body(
    req,
    z.object({ candidateId: z.string().min(1), action: z.enum(['PASS', 'SHORTLIST', 'REMOVE']) }),
  )
  if (action === 'REMOVE') {
    await removeShortlist(ctx, roleId, candidateId)
    return ok({ removed: true })
  }
  return ok(await companySwipe(ctx, u.id, roleId, candidateId, action))
})
