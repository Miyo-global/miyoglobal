import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { logContact } from '@/server/services/select'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('ADMIN')
  const { note } = await body(req, z.object({ note: z.string().max(300) }))
  return ok(await logContact(u.id, id, note))
})
