import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { decideJoin, updateMember } from '@/server/services/team'

export const PATCH = route<{ memberId: string }>(async (req, { memberId }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const raw = (await req
    .clone()
    .json()
    .catch(() => ({}))) as { decision?: unknown }
  if (raw.decision === 'APPROVE' || raw.decision === 'DECLINE')
    return ok(await decideJoin(ctx, u.id, memberId, raw.decision === 'APPROVE'))
  return ok(
    await updateMember(
      ctx,
      u.id,
      memberId,
      await body(
        req,
        z.object({
          hasSeat: z.boolean().optional(),
          memberRole: z.enum(['ADMIN', 'HIRING_MANAGER']).optional(),
        }),
      ),
    ),
  )
})
