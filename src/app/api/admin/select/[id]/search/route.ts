import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { searchForSelect } from '@/server/services/select'

export const GET = route<{ id: string }>(async (req, { id }) => {
  await apiUser('ADMIN')
  const sp = new URL(req.url).searchParams
  return ok(
    await searchForSelect(id, {
      skill: sp.get('skill') ?? undefined,
      city: sp.get('city') ?? undefined,
      minFit: Number(sp.get('minFit') ?? 0) || 0,
    }),
  )
})
