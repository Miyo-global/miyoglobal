import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { threadMessages } from '@/server/services/chat'

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser()
  await threadMessages(u, id)
  return ok({ read: true })
})
