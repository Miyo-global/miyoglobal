import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { withdraw } from '@/server/services/chat'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('CANDIDATE')
  const { reason } = await body(req, z.object({ reason: z.string().max(200).optional() }))
  return ok(await withdraw(u, id, reason))
})
