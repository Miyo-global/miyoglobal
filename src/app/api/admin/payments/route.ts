import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'

export const GET = route(async (req) => {
  await apiUser('ADMIN')
  const sp = new URL(req.url).searchParams
  return ok(
    await db.payment.findMany({
      where: {
        ...(sp.get('status') ? { status: sp.get('status')! } : {}),
        ...(sp.get('currency') ? { currency: sp.get('currency')! } : {}),
        ...(sp.get('purpose') ? { purpose: sp.get('purpose')! } : {}),
      },
      include: { company: true, invoice: true },
      orderBy: { createdAt: 'desc' },
    }),
  )
})
