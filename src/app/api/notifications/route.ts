import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { now } from '@/server/clock'

export const GET = route(async () => {
  const u = await apiUser()
  return ok(
    await db.notification.findMany({ where: { userId: u.id }, orderBy: { createdAt: 'desc' }, take: 100 }),
  )
})

export const POST = route(async () => {
  const u = await apiUser()
  await db.notification.updateMany({ where: { userId: u.id, readAt: null }, data: { readAt: await now() } })
  return ok({ read: true })
})
