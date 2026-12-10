import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { pickSlot } from '@/server/services/chat'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('CANDIDATE')
  const v = await body(req, z.object({ slot: z.string().nullable(), note: z.string().max(300).optional() }))
  return ok(await pickSlot(u, id, v.slot, v.note))
})
