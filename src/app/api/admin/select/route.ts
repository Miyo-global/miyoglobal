import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { sweepSelect } from '@/server/services/select'

export const GET = route(async (req) => {
  await apiUser('ADMIN')
  await sweepSelect()
  const s = new URL(req.url).searchParams.get('status')
  return ok(
    await db.selectRequest.findMany({
      where: s ? { status: { in: s.split(',') } } : {},
      include: { role: true, company: true, entries: true },
      orderBy: { dueAt: 'asc' },
    }),
  )
})
