import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { quote } from '@/server/services/billing'
import { QuoteInput } from '@/lib/schemas/billing'

export const POST = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  return ok(await quote(ctx, await body(req, QuoteInput)))
})
