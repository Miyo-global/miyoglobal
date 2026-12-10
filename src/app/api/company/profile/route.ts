import { z } from 'zod'
import { db } from '@/server/db'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { fail } from '@/lib/errors'

export const PATCH = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  if (!ctx.canAdminBilling) fail('FORBIDDEN', 'Only the owner or an admin can edit the company profile.')
  const v = await body(
    req,
    z.object({
      displayName: z.string().trim().min(1, 'Enter the company name.').max(80),
      about: z.string().trim().max(500, 'Keep this under 500 characters.'),
      website: z.string().trim().max(120),
      city: z.string().trim().min(1, 'Enter the city.').max(60),
      sizeBand: z.enum(['1-10', '11-50', '51-200', '201-1000', '1000+']),
    }),
  )
  await db.company.update({ where: { id: ctx.company.id }, data: v })
  return ok(v)
})
