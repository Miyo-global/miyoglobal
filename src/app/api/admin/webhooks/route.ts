import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'

export const GET = route(async () => {
  await apiUser('ADMIN')
  return ok(await db.outboundWebhook.findMany({ orderBy: { createdAt: 'desc' } }))
})
