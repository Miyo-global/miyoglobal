import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { requireRecruiter } from '@/server/services/company'
import { assertBlind, loadCandidate, toCandidateView } from '@/server/serializers/candidate'
import { fail } from '@/lib/errors'

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser()
  const c = await loadCandidate(id)
  if (!c) return fail('NOT_FOUND', 'This candidate is no longer visible.')
  if (u.role === 'RECRUITER') {
    const ctx = await requireRecruiter(u.id)
    const blocked = await db.blockedCompany.findFirst({
      where: { candidateId: id, companyId: ctx.company.id },
    })
    if (blocked || !['PUBLISHED', 'PAUSED'].includes(c.visibility))
      fail('NOT_FOUND', 'This candidate is no longer visible.')
  } else if (u.role !== 'ADMIN') fail('FORBIDDEN', 'This account cannot do that.')
  return ok(assertBlind(toCandidateView(c, { revealed: false, at: await now() }), c))
})
