import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { createShareLink } from '@/server/services/roles'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const { candidateId } = await body(req, z.object({ candidateId: z.string().min(1) }))
  return ok(await createShareLink(ctx, u.id, id, candidateId), 201)
})
