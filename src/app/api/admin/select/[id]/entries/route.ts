import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { addEntry } from '@/server/services/select'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('ADMIN')
  const { candidateId } = await body(req, z.object({ candidateId: z.string().min(1) }))
  return ok(await addEntry(u.id, id, candidateId), 201)
})
