import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { companyAnalytics } from '@/server/services/analytics'
import { fail } from '@/lib/errors'

export const GET = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  if (!ctx.features.analytics) fail('PLAN_FEATURE', 'Analytics are on Growth and Team.')
  return ok(await companyAnalytics(ctx.company.id, new URL(req.url).searchParams.get('roleId')))
})
