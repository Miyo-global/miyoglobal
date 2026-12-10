import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'

export const GET = route(async (req) => {
  await apiUser('ADMIN')
  const sp = new URL(req.url).searchParams
  const status = (sp.get('status') ?? 'MANUAL_REVIEW,INFO_REQUESTED').split(',')
  const rows = await db.verificationCase.findMany({
    where: { status: { in: status } },
    include: { company: true },
    orderBy: { submittedAt: 'asc' },
  })
  return ok(rows)
})
