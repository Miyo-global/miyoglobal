import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { blockCompany, unblockCompany } from '@/server/services/profile'

export const POST = route<{ companyId: string }>(async (_req, { companyId }) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  await blockCompany(p.id, companyId, u.id)
  return ok({ blocked: true })
})

export const DELETE = route<{ companyId: string }>(async (_req, { companyId }) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  await unblockCompany(p.id, companyId)
  return ok({ blocked: false })
})
