import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { cancelDowngrade, scheduleDowngrade } from '@/server/services/billing'

export const POST = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const { planCode } = await body(req, z.object({ planCode: z.string() }))
  return ok(await scheduleDowngrade(ctx, u.id, planCode))
})

export const DELETE = route(async () => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  return ok(await cancelDowngrade(ctx))
})
