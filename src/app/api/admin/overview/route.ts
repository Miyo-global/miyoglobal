import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { adminOverview, queueTiles } from '@/server/services/analytics'

export const GET = route(async () => {
  await apiUser('ADMIN')
  return ok({ ...(await adminOverview()), queues: await queueTiles() })
})
