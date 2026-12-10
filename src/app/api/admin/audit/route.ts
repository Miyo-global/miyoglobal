import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'

export const GET = route(async (req) => {
  await apiUser('ADMIN')
  const sp = new URL(req.url).searchParams
  return ok(
    await db.auditLog.findMany({
      where: {
        ...(sp.get('actor') ? { actorUserId: sp.get('actor')! } : {}),
        ...(sp.get('action') ? { action: { contains: sp.get('action')! } } : {}),
        ...(sp.get('target') ? { targetId: sp.get('target')! } : {}),
      },
      include: { actor: { select: { fullName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    }),
  )
})
