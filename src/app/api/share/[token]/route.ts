import { ok, route } from '@/server/http'
import { resolveShare } from '@/server/services/share'
import { fail } from '@/lib/errors'

export const GET = route<{ token: string }>(async (_req, { token }) => {
  const r = await resolveShare(token)
  if (r.state === 'missing') return fail('NOT_FOUND', 'This link does not exist.')
  if (r.state === 'expired')
    return fail('LINK_EXPIRED', `This link expired on ${r.date}. Ask ${r.by} for a new one.`)
  if (r.state === 'revoked')
    return fail('LINK_EXPIRED', `This link was turned off on ${r.date}. Ask ${r.by} for a new one.`)
  if (r.state === 'gone') return fail('LINK_EXPIRED', 'This candidate is no longer visible.')
  return ok(r)
})
