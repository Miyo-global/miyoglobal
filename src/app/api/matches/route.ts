import { matchName } from '@/server/serializers/candidate'
import { z } from 'zod'
import { db } from '@/server/db'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { expireDueRecords, requestMatch } from '@/server/services/matching'

export const GET = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  await expireDueRecords()
  const sp = new URL(req.url).searchParams
  const rows = await db.match.findMany({
    where: {
      companyId: ctx.company.id,
      status: { in: ['ACTIVE', 'HIRED', 'CLOSED', 'EXPIRED'] },
      acceptedAt: { not: null },
      ...(sp.get('role') ? { roleId: sp.get('role')! } : {}),
      ...(sp.get('stage') ? { stage: sp.get('stage')! } : {}),
      ...(sp.get('replyDue') ? { status: 'ACTIVE', companyFirstReplyAt: null } : {}),
    },
    include: { candidate: true, role: true },
    orderBy: { updatedAt: 'desc' },
  })
  return ok(
    rows.map((m) => ({
      id: m.id,
      candidate: matchName(m),
      role: m.role.title,
      ref: m.role.ref,
      stage: m.stage,
      status: m.status,
      companyReplyBy: m.companyReplyBy,
      companyFirstReplyAt: m.companyFirstReplyAt,
    })),
  )
})

export const POST = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const v = await body(
    req,
    z.object({
      roleId: z.string().min(1),
      candidateId: z.string().min(1),
      note: z.string().max(280, 'Keep the note under 280 characters.').optional(),
    }),
  )
  return ok(await requestMatch(ctx, u.id, v.roleId, v.candidateId, v.note), 201)
})
