import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { askPermission, recordPermission } from '@/server/services/select'

/** POST asks the candidate in the app; PUT records an answer they gave on a call. */
export const POST = route<{ id: string; entryId: string }>(async (_req, { id, entryId }) => {
  const u = await apiUser('ADMIN')
  return ok(await askPermission(u.id, id, entryId))
})

export const PUT = route<{ id: string; entryId: string }>(async (req, { id, entryId }) => {
  const u = await apiUser('ADMIN')
  const v = await body(
    req,
    z.object({
      kind: z.enum(['SHORTLIST', 'INTRODUCTION']),
      granted: z.boolean(),
      evidenceRef: z.string().max(200),
    }),
  )
  return ok(await recordPermission(u.id, id, entryId, v))
})
