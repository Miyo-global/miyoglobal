import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { interviewsFor, matchForUser, proposeInterview } from '@/server/services/chat'

export const POST = route<{ id: string }>(async (req, { id }) => {
  const u = await apiUser()
  const v = await body(
    req,
    z.object({
      slots: z.array(z.string()).min(1, 'Offer at least one time.').max(3, 'Offer up to 3 times.'),
      mode: z.enum(['VIDEO', 'PHONE', 'ONSITE']),
      durationMin: z.union([z.literal(30), z.literal(45), z.literal(60)]),
      locationOrLink: z.string().max(300).default(''),
    }),
  )
  return ok(await proposeInterview(u, id, v), 201)
})

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser()
  await matchForUser(u, id)
  return ok(await interviewsFor(id))
})
