import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { shortlistFor } from '@/server/services/select'

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const { request: r, items } = await shortlistFor(ctx.company.id, id)
  return ok({
    id: r.id,
    status: r.status,
    outcome: r.outcome,
    brief: r.brief,
    briefVersion: r.briefVersion,
    kickoffAt: r.kickoffAt,
    dueAt: r.dueAt,
    shortlistSharedAt: r.shortlistSharedAt,
    role: { id: r.role.id, ref: r.role.ref, title: r.role.title },
    entries: items,
  })
})
