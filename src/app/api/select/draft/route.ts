import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { saveDraft } from '@/server/services/select'
import { BriefInput } from '@/lib/schemas/select'

export const PUT = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const v = await body(req, z.object({ roleId: z.string().min(1, 'Pick a role.'), brief: BriefInput }))
  return ok(await saveDraft(ctx, u.id, v.roleId, v.brief))
})
