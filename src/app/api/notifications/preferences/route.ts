import { z } from 'zod'
import { db } from '@/server/db'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { NOTIFY_CATEGORIES, readPrefs } from '@/lib/notify-prefs'

const channel = z.object({ inapp: z.boolean(), email: z.boolean() })
const schema = z.object(
  Object.fromEntries(NOTIFY_CATEGORIES.map((c) => [c.key, channel.optional()])) as Record<
    (typeof NOTIFY_CATEGORIES)[number]['key'],
    z.ZodOptional<typeof channel>
  >,
)

export const GET = route(async () => {
  const u = await apiUser()
  const row = await db.user.findUniqueOrThrow({ where: { id: u.id }, select: { notifyPrefs: true } })
  return ok(readPrefs(row.notifyPrefs))
})

export const PATCH = route(async (req) => {
  const u = await apiUser()
  const patch = await body(req, schema.strict())
  const row = await db.user.findUniqueOrThrow({ where: { id: u.id }, select: { notifyPrefs: true } })
  const next = { ...readPrefs(row.notifyPrefs), ...patch }
  await db.user.update({ where: { id: u.id }, data: { notifyPrefs: next } })
  return ok(next)
})
