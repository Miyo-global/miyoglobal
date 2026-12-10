import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'

export const GET = route(async (req) => {
  await apiUser()
  const q = new URL(req.url).searchParams.get('q')?.trim() ?? ''
  const rows = await db.skill.findMany({
    where: q ? { name: { contains: q } } : {},
    orderBy: { name: 'asc' },
    take: 20,
  })
  return ok(rows.map((s) => ({ id: s.id, name: s.name, hasExam: s.hasExam })))
})
