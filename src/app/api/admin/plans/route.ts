import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { getSetting } from '@/server/settings'
import { updatePlans } from '@/server/services/admin'

export const GET = route(async () => {
  await apiUser('ADMIN')
  return ok({
    plans: await db.plan.findMany(),
    extraUnlockInr: Number(await getSetting('extra_unlock_inr')),
    extraUnlockAed: Number(await getSetting('extra_unlock_aed')),
  })
})

export const PATCH = route(async (req) => {
  const u = await apiUser('ADMIN')
  const v = await body(
    req,
    z.object({
      plans: z.array(z.object({ code: z.string(), priceAedMinor: z.number().int() })),
      extraUnlockAed: z.number().int().min(1),
    }),
  )
  return ok(await updatePlans(u.id, v))
})
