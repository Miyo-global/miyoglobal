import { z } from 'zod'

const line = (max: number) => z.string().trim().max(max)

export const BriefInput = z.object({
  mustHaves: z
    .array(line(120))
    .max(6)
    .transform((a) => [...new Set(a.filter(Boolean))]),
  dealBreakers: line(400).default(''),
  idealBackground: line(400).default(''),
  interviewAvailability: z.array(line(40)).max(6, 'Pick up to 6 slots.').default([]),
  hiringManagerNotes: line(1000).default(''),
})

export const EntryInput = z.object({
  rank: z.number().int().min(1).max(10).optional(),
  whyPicked: line(300).optional(),
  strengths: z.array(line(80)).max(3).optional(),
  worthAsking: z.array(line(120)).max(3).optional(),
  evidence: z
    .array(z.object({ criterion: line(120), evidence: line(240) }))
    .max(6)
    .optional(),
  availability: line(160).optional(),
})
