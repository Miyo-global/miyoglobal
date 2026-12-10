import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { fail } from '@/lib/errors'

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const r = await db.selectRequest.findFirst({
    where: { id, companyId: ctx.company.id },
    include: { role: true, entries: { orderBy: { rank: 'asc' } } },
  })
  if (!r) return fail('NOT_FOUND', 'Request not found.')
  return ok(r.status === 'SHORTLIST_READY' || r.status === 'CLOSED' ? r : { ...r, entries: [] })
})
