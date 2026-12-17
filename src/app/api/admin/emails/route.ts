import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { audit } from '@/server/audit'
import { db } from '@/server/db'
import { flush } from '@/server/email'

/** Sends one failed email again, or everything waiting. */
export const POST = route(async (req) => {
  const u = await apiUser('ADMIN')
  const v = await body(req, z.object({ id: z.string().optional() }))
  if (v.id)
    await db.emailDelivery.updateMany({ where: { id: v.id, status: 'FAILED' }, data: { attempts: 0 } })
  const r = await flush(v.id ? [v.id] : undefined)
  await audit(u.id, 'email.retry', 'EMAIL_DELIVERY', v.id ?? 'all', undefined, r)
  return ok(r)
})
