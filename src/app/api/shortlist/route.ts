import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'

export const GET = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const roleId = new URL(req.url).searchParams.get('roleId')
  const rows = await db.swipe.findMany({
    where: {
      side: 'COMPANY',
      action: 'SHORTLIST',
      role: { companyId: ctx.company.id },
      ...(roleId ? { roleId } : {}),
    },
    include: { candidate: true, role: true },
  })
  return ok(
    rows.map((s) => ({
      roleId: s.roleId,
      role: s.role.title,
      candidateId: s.candidateId,
      name: `${s.candidate.firstName} ${s.candidate.lastName.slice(0, 1)}.`,
      fitScore: s.fitScore,
      at: s.updatedAt,
    })),
  )
})
