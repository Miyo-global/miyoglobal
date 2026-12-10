import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { removeEntry, updateEntry } from '@/server/services/select'

export const PATCH = route<{ id: string; entryId: string }>(async (req, { id, entryId }) => {
  await apiUser('ADMIN')
  const v = await body(
    req,
    z.object({
      rank: z.number().int().min(1).max(5).optional(),
      whyPicked: z.string().max(300).optional(),
      strengths: z.array(z.string().max(80)).max(3).optional(),
      worthAsking: z.array(z.string().max(120)).max(3).optional(),
      confirmed: z.boolean().optional(),
    }),
  )
  return ok(await updateEntry(id, entryId, v))
})

export const DELETE = route<{ id: string; entryId: string }>(async (_req, { id, entryId }) => {
  await apiUser('ADMIN')
  await removeEntry(id, entryId)
  return ok({ removed: true })
})
