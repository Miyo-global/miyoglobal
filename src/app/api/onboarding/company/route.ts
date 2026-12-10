import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { completeCompanySetup } from '@/server/services/onboarding'
import { CompanySetup } from '@/lib/schemas/onboarding'

const Schema = CompanySetup.extend({ then: z.enum(['verify', 'later']).default('verify') })

export const POST = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const { then, ...input } = await body(req, Schema)
  const c = await completeCompanySetup(u, input)
  return ok({ companyId: c.id, redirectTo: then === 'verify' ? '/r/company/verify' : '/r/home' }, 201)
})
