import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { decideEntry } from '@/server/services/select'

export const POST = route<{ entryId: string }>(async (req, { entryId }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const v = await body(
    req,
    z.object({ decision: z.enum(['INTERVIEW', 'PASS']), reason: z.string().max(300).optional() }),
  )
  return ok(await decideEntry(ctx, u.id, entryId, v.decision, v.reason))
})
