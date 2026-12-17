import { z } from 'zod'

export const BLOCK_LIMITS = {
  headline: 90,
  whatIBring: 400,
  projectProud: 400,
  myJourney: 600,
  employerDisplay: 80,
} as const

export const PatchBlock = z.discriminatedUnion('block', [
  z.object({
    block: z.literal('headline'),
    value: z.string().trim().max(90, 'Keep your headline under 90 characters.'),
  }),
  z.object({
    block: z.literal('whatIBring'),
    value: z.string().trim().max(400, 'Keep this under 400 characters.'),
  }),
  z.object({
    block: z.literal('projectProud'),
    value: z.string().trim().max(400, 'Keep this under 400 characters.'),
  }),
  z.object({
    block: z.literal('myJourney'),
    value: z.string().trim().max(600, 'Keep this under 600 characters.'),
  }),
  z.object({ block: z.literal('employerDisplay'), value: z.string().trim().max(80) }),
  z.object({
    block: z.literal('private'),
    value: z.object({
      phone: z
        .string()
        .trim()
        .max(20)
        .regex(/^[+\d\s-]*$/, 'Use digits, spaces and + only.')
        .optional()
        .default(''),
      linkedinUrl: z.string().trim().max(200).optional().default(''),
      portfolioUrl: z
        .string()
        .trim()
        .max(200)
        .regex(/^(https?:\/\/\S+)?$/, 'Start the link with https://')
        .optional()
        .default(''),
      hideMedia: z.boolean().optional(),
    }),
  }),
  z.object({
    block: z.literal('basics'),
    value: z.object({
      currentTitle: z.string().trim().min(1, 'Enter your current title.').max(80),
      city: z.string().trim().min(1, 'Enter your city.').max(60),
      noticePeriodDays: z.coerce
        .number()
        .refine((n) => [0, 15, 30, 45, 60, 90].includes(n), 'Pick a notice period.'),
      payAmount: z.coerce
        .number()
        .positive('Check this number. Pay is per year in lakh for INR, per month for AED.'),
      payCurrency: z.enum(['INR', 'AED']),
      workModes: z.array(z.enum(['ONSITE', 'HYBRID', 'REMOTE'])).min(1, 'Pick at least one way of working.'),
    }),
  }),
])

export const ExperienceInput = z.object({
  kind: z.enum(['JOB', 'EDUCATION']),
  org: z.string().trim().min(1, 'Enter the organisation.').max(100),
  orgDescriptor: z
    .string()
    .trim()
    .min(1, 'Describe it without the name, e.g. "Fintech, 200 people, Bengaluru".')
    .max(80),
  title: z.string().trim().min(1, 'Enter your title or course.').max(100),
  startDate: z.string().min(7, 'Enter a start month.'),
  endDate: z.string().optional().nullable(),
  summary: z.string().trim().max(280, 'Keep this under 280 characters.').optional().default(''),
})

export const SkillsInput = z
  .array(
    z.object({
      skillId: z.string().min(1),
      level: z.coerce.number().int().min(1).max(5),
      years: z.coerce.number().int().min(0).max(40),
    }),
  )
  .min(1, 'Pick at least one skill so companies can find you.')
  .max(8, 'Pick up to 8 skills.')
