import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { addNote } from '@/server/services/chat'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser()
  const { body: text } = await body(req, z.object({ body: z.string() }))
  return ok(await addNote(u, id, text), 201)
})
