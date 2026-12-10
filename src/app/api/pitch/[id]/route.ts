import { z } from 'zod'
import { ok, route, body } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { autoChecks, editPitch, pitchDetail, profileForUser } from '@/server/services/pitch'
import { pitchView } from '@/server/serializers/candidate'

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const pitch = await pitchDetail(p.id, id)
  return ok({
    ...pitchView(pitch),
    status: pitch.status,
    pullQuote: pitch.pullQuote,
    checks: autoChecks(pitch),
  })
})

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const input = await body(
    req,
    z.object({ transcript: z.string().max(3000).optional(), pullQuote: z.string().max(300).optional() }),
  )
  const pitch = await editPitch(p.id, id, input)
  return ok({ transcript: pitch.transcript, pullQuote: pitch.pullQuote })
})
