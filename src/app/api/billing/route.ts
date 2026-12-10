import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { billingOverview } from '@/server/services/billing'

export const GET = route(async () => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const o = await billingOverview(ctx)
  return ok({
    plan: o.plan,
    pending: o.pending,
    period: { start: o.sub.currentPeriodStart, end: o.sub.currentPeriodEnd },
    unlocks: o.unlocks,
    openRoles: o.open,
    seats: o.seats,
    payments: o.payments,
  })
})
