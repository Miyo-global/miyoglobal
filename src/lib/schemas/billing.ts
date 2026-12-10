import { z } from 'zod'

export const QuoteInput = z.object({
  purpose: z.enum(['SUBSCRIPTION', 'EXTRA_UNLOCKS', 'SELECT_FEE']),
  planCode: z.string().optional(),
  quantity: z.number().int().optional(),
  selectRequestId: z.string().optional(),
  returnTo: z.string().optional(),
})
