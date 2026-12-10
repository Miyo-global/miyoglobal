import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { closeRole } from '@/server/services/roles'
import { CLOSE_REASONS } from '@/lib/close-reasons'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const { reason } = await body(
    req,
    z.object({ reason: z.enum(CLOSE_REASONS, { message: 'Pick a reason.' }) }),
  )
  return ok(await closeRole(ctx, u.id, id, reason))
})
