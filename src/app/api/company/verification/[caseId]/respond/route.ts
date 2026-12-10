import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { respondToInfo } from '@/server/services/verification'

export const POST = route<{ caseId: string }>(async (req, { caseId }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const body = (await req.json().catch(() => ({}))) as { inputs?: Record<string, unknown>; message?: string }
  return ok({ case: await respondToInfo(ctx.company.id, u.id, caseId, body) })
})
