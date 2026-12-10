import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { expireDueRecords } from '@/server/services/matching'

const TAB: Record<string, string[]> = {
  requests: ['REQUESTED'],
  active: ['ACTIVE'],
  past: ['DECLINED', 'EXPIRED', 'CLOSED', 'HIRED'],
}

export const GET = route(async (req) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  await expireDueRecords()
  const tab = new URL(req.url).searchParams.get('tab') ?? 'requests'
  const rows = await db.match.findMany({
    where: { candidateId: p.id, status: { in: TAB[tab] ?? TAB.requests } },
    include: { company: true, role: true },
    orderBy: { updatedAt: 'desc' },
  })
  return ok(
    rows.map((m) => ({
      id: m.id,
      company: m.company.displayName,
      role: m.role.title,
      status: m.status,
      stage: m.stage,
      respondBy: m.respondBy,
    })),
  )
})
