import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { completeErasure, completeExport } from '@/server/services/privacy'
import { fail } from '@/lib/errors'

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser('ADMIN')
  const r = await db.dataRequest.findUnique({ where: { id } })
  if (!r) return fail('NOT_FOUND', 'Request not found.')
  return ok(r.kind === 'ERASURE' ? await completeErasure(id, u.id) : await completeExport(id, u.id))
})
