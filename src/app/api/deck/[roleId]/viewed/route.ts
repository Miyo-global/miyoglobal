import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { track } from '@/server/events'

export const POST = route<{ roleId: string }>(async (req, { roleId }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const v = await body(
    req,
    z.object({
      candidateId: z.string(),
      position: z.number().int(),
      fitScore: z.number().int(),
      event: z
        .enum([
          'deck_card_viewed',
          'deck_video_played',
          'deck_end_reached',
          'deck_filter_changed',
          'paywall_shown',
        ])
        .default('deck_card_viewed'),
      extra: z.record(z.string(), z.unknown()).optional(),
    }),
  )
  await track(
    v.event,
    { roleId, candidateId: v.candidateId, position: v.position, fitScore: v.fitScore, ...(v.extra ?? {}) },
    { userId: u.id, companyId: ctx.company.id, role: 'RECRUITER' },
  )
  return ok({})
})
