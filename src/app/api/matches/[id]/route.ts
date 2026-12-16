import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { now } from '@/server/clock'
import { matchForUser } from '@/server/services/chat'
import { requireRecruiter } from '@/server/services/company'
import { withdrawRequest } from '@/server/services/matching'
import { loadCandidate, toCandidateView, assertBlind, identityShared } from '@/server/serializers/candidate'

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser()
  const { m, side } = await matchForUser(u, id, { allowRequested: true })
  const revealed = identityShared(m)
  const c = (await loadCandidate(m.candidateId))!
  const view = toCandidateView(c, {
    revealed: side === 'CANDIDATE' || revealed,
    at: await now(),
    self: side === 'CANDIDATE',
  })
  if (side === 'COMPANY' && !revealed) assertBlind(view, c)
  return ok({
    id: m.id,
    status: m.status,
    stage: m.stage,
    role: { id: m.role.id, title: m.role.title, ref: m.role.ref },
    company: { id: m.company.id, name: m.company.displayName },
    candidate: view,
    respondBy: m.respondBy,
    companyReplyBy: m.companyReplyBy,
  })
})

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  return ok(await withdrawRequest(ctx, u.id, id))
})
