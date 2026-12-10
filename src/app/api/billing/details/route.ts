import { z } from 'zod'
import { db } from '@/server/db'
import { body, ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { fail } from '@/lib/errors'
import { formatError } from '@/lib/verification-rules'

export const PATCH = route(async (req) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  if (!ctx.canAdminBilling)
    fail('NOT_BILLING_ADMIN', 'Only the company owner or an admin can edit billing details.')
  const v = await body(
    req,
    z.object({
      billingName: z.string().trim().min(1, 'Enter the billing name.').max(160),
      billingAddress: z.string().trim().min(1, 'Enter the billing address.').max(300),
      taxId: z.string().trim().max(20).optional(),
    }),
  )
  const tax = (v.taxId ?? '').toUpperCase()
  if (tax) {
    const err = ctx.company.billingCurrency === 'INR' ? formatError('gstin', tax) : formatError('trn', tax)
    if (err) fail('VALIDATION', err, { fields: { taxId: err } })
  }
  await db.company.update({
    where: { id: ctx.company.id },
    data: { billingName: v.billingName, billingAddress: v.billingAddress, taxId: tax || null },
  })
  return ok({ saved: true })
})
