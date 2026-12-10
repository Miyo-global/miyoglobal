import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'

export const GET = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const roleId = new URL(req.url).searchParams.get('roleId')
  const rows = await db.match.findMany({
    where: {
      companyId: ctx.company.id,
      acceptedAt: { not: null },
      status: { in: ['ACTIVE', 'HIRED'] },
      ...(roleId ? { roleId } : {}),
    },
    include: { candidate: true, role: true, events: { orderBy: { createdAt: 'desc' }, take: 1 } },
  })
  return ok(
    rows.map((m) => ({
      id: m.id,
      name: `${m.candidate.firstName} ${m.candidate.lastName}`,
      role: m.role.title,
      stage: m.stage,
      fit: m.fitScore,
      since: m.events[0]?.createdAt ?? m.acceptedAt,
    })),
  )
})
