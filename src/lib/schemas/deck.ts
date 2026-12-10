import { z } from 'zod'

export const DeckFiltersSchema = z.object({
  minFit: z.coerce
    .number()
    .refine((n) => [0, 50, 60, 70, 80].includes(n))
    .default(0),
  bands: z.array(z.enum(['IN_BAND', 'STRETCH', 'OUT_OF_BAND'])).default(['IN_BAND', 'STRETCH']),
  verifiedOnly: z.boolean().default(false),
  maxNotice: z.coerce.number().nullable().default(null),
  cities: z.array(z.string()).default([]),
  hasInterview: z.boolean().default(false),
  showPassed: z.boolean().default(false),
  showShortlisted: z.boolean().default(false),
})

export function parseFilters(raw: string | null) {
  try {
    return DeckFiltersSchema.parse(raw ? JSON.parse(raw) : {})
  } catch {
    return DeckFiltersSchema.parse({})
  }
}
