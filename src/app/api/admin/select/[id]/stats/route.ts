import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { updateStats } from '@/server/services/select'

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('ADMIN')
  const n = z.coerce.number().int().min(0).max(100000)
  return ok(
    await updateStats(
      u.id,
      id,
      await body(req, z.object({ scored: n, contacted: n, interested: n, screened: n })),
    ),
  )
})
