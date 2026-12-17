import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { adminDecide } from '@/server/services/verification'

export const POST = route<{ caseId: string }>(async (req, { caseId }) => {
  const u = await apiUser('ADMIN')
  const v = await body(
    req,
    z.object({
      action: z.enum(['APPROVE', 'REQUEST_INFO', 'REJECT', 'START_REVIEW']),
      tier: z.enum(['BASIC', 'VERIFIED', 'TRUSTED']).optional(),
      message: z.string().max(1000).optional(),
      evidenceRef: z.string().max(300).optional(),
    }),
  )
  return ok(await adminDecide(u.id, caseId, v.action, v.tier, v.message, v.evidenceRef))
})
