import { db } from '@/server/db'
import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { requireRecruiter } from '@/server/services/company'
import { fail } from '@/lib/errors'

export const GET = route<{ number: string }>(async (_req, { number }) => {
  const u = await apiUser('RECRUITER')
  const ctx = await requireRecruiter(u.id)
  const inv = await db.invoice.findFirst({
    where: { number, payment: { companyId: ctx.company.id } },
    include: { payment: true },
  })
  if (!inv) return fail('NOT_FOUND', 'Invoice not found.')
  return ok(inv)
})
