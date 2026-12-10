import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { now } from '@/server/clock'
import { profileForUser } from '@/server/services/pitch'
import { ownAssessment, publicItems, sweep } from '@/server/services/assessments'

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  await sweep(p.id)
  const a = await ownAssessment(p.id, id)
  const t = await now()
  return ok({
    id: a.id,
    type: a.type,
    status: a.status,
    deadlineAt: a.deadlineAt,
    remainingSec: a.deadlineAt
      ? Math.max(0, Math.round((a.deadlineAt.getTime() - t.getTime()) / 1000))
      : null,
    items: publicItems(a.items),
  })
})
