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
  // Only this workspace's emails, through the fence: the sample desk has none, so it can never send real mail.
  const ids = (
    await db.emailDelivery.findMany({
      where: { status: { in: ['QUEUED', 'FAILED'] }, ...(v.id ? { id: v.id } : {}) },
      select: { id: true },
    })
  ).map((x) => x.id)
  if (v.id)
    await db.emailDelivery.updateMany({ where: { id: v.id, status: 'FAILED' }, data: { attempts: 0 } })
  const r = ids.length ? await flush(ids) : { tried: 0, sent: 0 }
  await audit(u.id, 'email.retry', 'EMAIL_DELIVERY', v.id ?? 'all', undefined, r)
  return ok(r)
})
