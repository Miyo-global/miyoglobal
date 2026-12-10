import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'

export const GET = route(async (req) => {
  await apiUser('ADMIN')
  const status = (new URL(req.url).searchParams.get('status') ?? 'FLAGGED,HUMAN_REVIEW').split(',')
  const rows = await db.assessment.findMany({
    where: { status: { in: status } },
    include: { candidate: true, skill: true },
    orderBy: { submittedAt: 'asc' },
  })
  return ok(
    rows.map((a) => ({
      id: a.id,
      type: a.type,
      status: a.status,
      score: a.score,
      candidate: `${a.candidate.firstName} ${a.candidate.lastName}`,
      skill: a.skill?.name ?? null,
    })),
  )
})
