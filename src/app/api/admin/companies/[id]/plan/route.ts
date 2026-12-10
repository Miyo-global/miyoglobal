import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { compPlan } from '@/server/services/admin'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('ADMIN')
  const v = await body(req, z.object({ planCode: z.string(), note: z.string().max(300) }))
  return ok(await compPlan(u.id, id, v.planCode, v.note))
})
