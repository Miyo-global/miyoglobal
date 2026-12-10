import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { rerun } from '@/server/services/verification'

export const POST = route<{ caseId: string }>(async (_req, { caseId }) => {
  const u = await apiUser('ADMIN')
  return ok(await rerun(u.id, caseId))
})
