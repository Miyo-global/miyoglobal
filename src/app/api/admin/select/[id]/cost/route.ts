import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { audit } from '@/server/audit'

/** Internal only: desk time and outside costs of one order, for contribution per assignment. Companies never see it. */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('ADMIN')
  const v = await body(
    req,
    z.object({
      deskMinutes: z.coerce.number().int().min(0).max(100_000),
      deliveryCostMinor: z.coerce.number().int().min(0).max(1_000_000_000),
    }),
  )
  await db.selectRequest.update({ where: { id }, data: v })
  await audit(u.id, 'select.cost', 'SELECT_REQUEST', id, undefined, v)
  return ok(v)
})
