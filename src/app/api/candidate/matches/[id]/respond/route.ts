import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { respondToMatch } from '@/server/services/matching'
import { blockCompany } from '@/server/services/profile'
import { db } from '@/server/db'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const v = await body(
    req,
    z.object({
      decision: z.enum(['ACCEPT', 'DECLINE']),
      reason: z.string().max(200).optional(),
      block: z.boolean().optional(),
    }),
  )
  const r = await respondToMatch(u.id, p.id, id, v.decision, v.reason)
  if (v.decision === 'DECLINE' && v.block) {
    const m = await db.match.findUniqueOrThrow({ where: { id } })
    await blockCompany(p.id, m.companyId, u.id)
  }
  return ok(r)
})
