import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'

export const GET = route<{ caseId: string }>(async (_req, { caseId }) => {
  await apiUser('ADMIN')
  return ok(
    await db.verificationCase.findUnique({ where: { id: caseId }, include: { company: true, checks: true } }),
  )
})
