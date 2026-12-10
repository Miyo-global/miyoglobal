import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { adminCharts } from '@/server/services/analytics'

export const GET = route(async (req) => {
  await apiUser('ADMIN')
  const range = Number(new URL(req.url).searchParams.get('range') ?? 30)
  return ok(await adminCharts([7, 30, 90].includes(range) ? range : 30))
})
