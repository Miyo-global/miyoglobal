import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { reportAction } from '@/server/services/admin'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('ADMIN')
  const v = await body(
    req,
    z.object({
      action: z.enum(['DISMISS', 'HIDE_MESSAGE', 'WARN_COMPANY', 'SUSPEND_USER', 'REVOKE_COMPANY']),
      note: z.string().max(500).default(''),
    }),
  )
  return ok(await reportAction(u.id, id, v.action, v.note))
})
