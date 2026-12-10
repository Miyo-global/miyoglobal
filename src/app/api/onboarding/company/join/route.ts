import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { joinCompany } from '@/server/services/onboarding'

export const POST = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const { companyId } = await body(req, z.object({ companyId: z.string().min(1) }))
  return ok(await joinCompany(u, companyId))
})
