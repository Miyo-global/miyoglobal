import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { currentCase, submitVerification } from '@/server/services/verification'
import { fail } from '@/lib/errors'

export const GET = route(async () => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  return ok({
    case: await currentCase(ctx.company.id),
    company: {
      status: ctx.company.verificationStatus,
      tier: ctx.company.trustTier,
      score: ctx.company.trustScore,
    },
  })
})

export const POST = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  if (!ctx.canAdminBilling) fail('FORBIDDEN', 'Only the company owner or an admin can submit verification.')
  const body = (await req.json().catch(() => ({}))) as { inputs?: Record<string, unknown> }
  return ok({ case: await submitVerification(ctx.company, u.id, body.inputs ?? {}) }, 201)
})
