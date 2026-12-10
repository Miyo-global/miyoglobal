import { z } from 'zod'
import { EMPLOYMENT_TYPES, ROLE_FAMILIES, SENIORITIES } from '../types'

const line = z.string().trim().max(120, 'Keep each line under 120 characters.')

export const RoleInput = z.object({
  title: z.string().trim().min(1, 'Enter a role title.').max(70, 'Keep the title under 70 characters.'),
  roleFamily: z.enum(ROLE_FAMILIES),
  seniority: z.enum(SENIORITIES),
  employmentType: z.enum(EMPLOYMENT_TYPES),
  contractMonths: z.coerce.number().int().min(1).max(36).nullish(),
  openings: z.coerce.number().int().min(1, 'At least 1 opening.').max(50, 'Up to 50 openings.'),
  hiringManagerId: z.string().min(1),
  requiredSkills: z
    .array(z.object({ skillId: z.string().min(1), minLevel: z.coerce.number().int().min(1).max(5) }))
    .max(6, 'Up to 6 required skills.'),
  niceSkills: z.array(z.string().min(1)).max(4, 'Up to 4 nice-to-have skills.'),
  payCurrency: z.enum(['INR', 'AED']),
  payPeriod: z.enum(['YEAR', 'MONTH']),
  payMin: z.coerce.number().min(0),
  payMax: z.coerce.number().min(0),
  city: z.string().trim().max(60),
  country: z.enum(['IN', 'AE']),
  workMode: z.enum(['ONSITE', 'HYBRID', 'REMOTE']),
  noticeMaxDays: z.coerce.number().refine((n) => [0, 15, 30, 45, 60, 90].includes(n)),
  summary: z.string().trim().max(280, 'Keep the summary under 280 characters.'),
  responsibilities: z.array(line).max(6, 'Up to 6 responsibilities.'),
  mustHaves: z.array(line).max(6, 'Up to 6 must-haves.'),
  niceToHaves: z.array(line).max(4, 'Up to 4 nice-to-haves.'),
  asyncQuestions: z.array(z.string().trim().max(200)).max(2, 'Up to 2 video questions.'),
})

export type RoleInputT = z.infer<typeof RoleInput>

export function publishErrors(r: {
  title: string
  requiredSkills: unknown[]
  payMin: number
  payMax: number
  city: string
  summary: string
}) {
  const e: Record<string, string> = {}
  if (!r.title.trim()) e.title = 'Enter a role title.'
  if (!r.requiredSkills.length) e.requiredSkills = 'Add at least one required skill.'
  if (!r.payMin || !r.payMax) e.payMin = 'Add a pay band. Roles without pay are not published.'
  else if (r.payMax < r.payMin) e.payMax = 'The maximum must be at least the minimum.'
  else if (r.payMax > r.payMin * 2)
    e.payMax = 'Keep the band tight: the maximum can be at most twice the minimum.'
  if (!r.city.trim()) e.city = 'Enter the city.'
  if (!r.summary.trim()) e.summary = 'Write a two-line summary.'
  return e
}

export const COPY_WARNINGS: [RegExp, string][] = [
  [/\brockstar\b/i, '"Rockstar" puts off experienced people. Describe the work instead.'],
  [/\bninja\b/i, '"Ninja" puts off experienced people. Describe the work instead.'],
  [/\bguru\b/i, '"Guru" puts off experienced people. Describe the work instead.'],
  [
    /work hard,? play hard/i,
    '"Work hard play hard" says little about the job. Describe the hours and the team instead.',
  ],
  [
    /fast-paced environment/i,
    '"Fast-paced environment" is vague. Say how often you ship or what deadlines look like.',
  ],
  [/competitive salary/i, '"Competitive salary" hides pay. The band is already on the card.'],
  [
    /immediate joiners only/i,
    '"Immediate joiners only" turns away good people. Set the notice limit instead.',
  ],
]

export function copyWarnings(texts: string[]) {
  const out = new Set<string>()
  for (const t of texts) {
    for (const [re, msg] of COPY_WARNINGS) if (re.test(t)) out.add(msg)
    for (const line of t.split('\n'))
      if (line.trim().length > 6 && line === line.toUpperCase() && /[A-Z]/.test(line))
        out.add('All-caps lines read as shouting. Use sentence case.')
  }
  return [...out]
}
