import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { moveClock } from '@/server/services/admin'

export const POST = route(async (req) => {
  const u = await apiUser('ADMIN')
  return ok(
    await moveClock(
      u.id,
      await body(
        req,
        z.object({ addHours: z.number().min(-10000).max(10000).optional(), reset: z.boolean().optional() }),
      ),
    ),
  )
})
