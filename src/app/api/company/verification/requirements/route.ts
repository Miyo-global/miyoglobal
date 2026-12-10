import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { fieldsFor } from '@/lib/verification-rules'

export const GET = route(async (req) => {
  await apiUser('RECRUITER')
  const sp = new URL(req.url).searchParams
  return ok(fieldsFor(sp.get('country') ?? 'IN', sp.get('entityType') ?? 'PRIVATE_LTD'))
})
