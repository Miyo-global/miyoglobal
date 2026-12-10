import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { loadCheckout } from '@/server/services/billing'
import { fail } from '@/lib/errors'

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const s = await loadCheckout(ctx, id)
  if (s.status === 'EXPIRED')
    fail('CHECKOUT_EXPIRED', 'This checkout expired. Go back to Billing to start again.')
  return ok(s)
})
