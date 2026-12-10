import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'

export const GET = route(async (req) => {
  await apiUser('ADMIN')
  const sp = new URL(req.url).searchParams
  const q = sp.get('q')?.trim()
  const role = sp.get('role')
  return ok(
    await db.user.findMany({
      where: {
        ...(role ? { role } : {}),
        ...(q ? { OR: [{ fullName: { contains: q } }, { email: { contains: q.toLowerCase() } }] } : {}),
      },
      orderBy: { createdAt: 'asc' },
      take: 100,
    }),
  )
})
