import { z } from 'zod'
import { body, demoToolsEnabled, ok, route } from '@/server/http'
import { moveClock } from '@/server/services/admin'
import { currentUser } from '@/server/auth/session'
import { fail } from '@/lib/errors'

export const POST = route(async (req) => {
  if (!demoToolsEnabled()) fail('DEMO_TOOLS_DISABLED', 'Demo tools are off on this build.')
  const u = await currentUser()
  return ok(
    await moveClock(
      u?.id ?? null,
      await body(req, z.object({ addHours: z.number().optional(), reset: z.boolean().optional() })),
    ),
  )
})
