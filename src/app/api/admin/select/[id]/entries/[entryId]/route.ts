import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { removeEntry, updateEntry } from '@/server/services/select'
import { EntryInput } from '@/lib/schemas/select'

export const PATCH = route<{ id: string; entryId: string }>(async (req, { id, entryId }) => {
  await apiUser('ADMIN')
  const e = await updateEntry(id, entryId, await body(req, EntryInput))
  return ok({ id: e.id, rank: e.rank })
})

export const DELETE = route<{ id: string; entryId: string }>(async (_req, { id, entryId }) => {
  await apiUser('ADMIN')
  await removeEntry(id, entryId)
  return ok({ removed: true })
})
