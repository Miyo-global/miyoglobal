import { z } from 'zod'
import { ROLE_FAMILIES } from '../types'

const req = (msg: string) => z.string().trim().min(1, msg)

export const CandidateStep1 = z.object({
  firstName: req('Enter your first name.').max(40),
  lastName: req('Enter your last name.').max(40),
  currentTitle: req('Enter your current job title.').max(80),
  roleFamily: z.enum(ROLE_FAMILIES, { message: 'Pick the area you work in.' }),
  yearsExperience: z.coerce
    .number({ message: 'Enter your years of experience.' })
    .int('Use whole years.')
    .min(0, 'Years cannot be negative.')
    .max(50, 'Check this number.'),
  city: req('Enter the city you live in.').max(60),
  country: z.enum(['IN', 'AE'], { message: 'Pick India or the UAE.' }),
  openTo: z.enum(['IN', 'AE', 'BOTH'], { message: 'Pick where you are open to work.' }),
})

export const CandidateStep2 = z.object({
  skills: z
    .array(
      z.object({
        skillId: z.string().min(1),
        level: z.coerce.number().int().min(1).max(5),
        years: z.coerce.number().int().min(0).max(40),
      }),
    )
    .min(1, 'Pick at least one skill so companies can find you.')
    .max(8, 'Pick up to 8 skills.'),
})

export const PAY_CHECK = 'Check this number. Pay is per year in lakh for INR, per month for AED.'

export const CandidateStep3 = z
  .object({
    payAmount: z.coerce.number({ message: 'Enter your expected pay.' }),
    payCurrency: z.enum(['INR', 'AED']),
    noticePeriodDays: z.coerce
      .number()
      .refine((n) => [0, 15, 30, 45, 60, 90].includes(n), 'Pick a notice period.'),
    workModes: z.array(z.enum(['ONSITE', 'HYBRID', 'REMOTE'])).min(1, 'Pick at least one way of working.'),
  })
  .superRefine((v, ctx) => {
    const bad = v.payAmount <= 0 || (v.payCurrency === 'INR' ? v.payAmount > 500 : v.payAmount > 200000)
    if (bad) ctx.addIssue({ code: 'custom', path: ['payAmount'], message: PAY_CHECK })
  })

export const CompanySetup = z.object({
  displayName: req('Enter the name candidates will see.').max(80),
  legalName: req('Enter the registered legal name.').max(120),
  country: z.enum(['IN', 'AE', 'OTHER']),
  entityType: z.string().min(1, 'Pick the type of company.'),
  city: req('Enter the city.').max(60),
  website: z.string().trim().max(120).optional().default(''),
  sizeBand: z.enum(['1-10', '11-50', '51-200', '201-1000', '1000+']),
  title: req('Enter your job title.').max(80),
})
