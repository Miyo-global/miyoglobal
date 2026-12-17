import { z } from 'zod'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { getSetting } from '@/server/settings'
import { updateSettings } from '@/server/services/admin'

export const GET = route(async () => {
  await apiUser('ADMIN')
  return ok({
    selectFeeInr: Number(await getSetting('select_fee_inr')),
    selectFeeAed: Number(await getSetting('select_fee_aed')),
    inrPerAed: Number(await getSetting('inr_per_aed')),
    clockOffsetHours: Number(await getSetting('demo_clock_offset_hours')),
  })
})

export const PATCH = route(async (req) => {
  const u = await apiUser('ADMIN')
  const v = await body(
    req,
    z.object({
      selectFeeInr: z.number().int().min(0).optional(),
      selectFeeAed: z.number().int().min(0).optional(),
      inrPerAed: z.number().optional(),
      seller: z
        .object({
          sellerLegalName: z.string().max(200),
          sellerAddress: z.string().max(500),
          sellerTaxId: z.string().max(60),
          sellerBankDetails: z.string().max(500),
        })
        .partial()
        .optional(),
      sellerApproved: z.boolean().optional(),
    }),
  )
  return ok(await updateSettings(u.id, v))
})
