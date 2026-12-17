import { db, people } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { unlockBalance } from '@/server/services/ledger'

export const GET = route<{ id: string }>(async (_req, { id }) => {
  await apiUser('ADMIN')
  const c = await db.company.findUnique({
    where: { id },
    include: {
      members: { where: { user: await people() }, include: { user: true } },
      roles: true,
      payments: true,
      ledger: { orderBy: { createdAt: 'desc' } },
      verifications: true,
    },
  })
  return ok({ ...c, unlocks: c ? await unlockBalance(id) : null })
})
