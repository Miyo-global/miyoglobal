import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { unlockBalance } from '@/server/services/ledger'
import { expireDueRecords } from '@/server/services/matching'

export const GET = route(async () => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  await expireDueRecords()
  return ok(await unlockBalance(ctx.company.id))
})
