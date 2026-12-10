import { NextResponse } from 'next/server'
import { route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { requireRecruiter } from '@/server/services/company'
import { fail } from '@/lib/errors'

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser()
  const c = await db.candidateProfile.findUnique({ where: { id }, include: { user: true } })
  if (!c) return fail('NOT_FOUND', 'Resume not found.')
  if (u.role === 'RECRUITER') {
    const ctx = await requireRecruiter(u.id)
    const m = await db.match.findFirst({
      where: {
        candidateId: id,
        companyId: ctx.company.id,
        status: { in: ['ACTIVE', 'HIRED', 'CLOSED'] },
        acceptedAt: { not: null },
      },
    })
    if (!m) fail('FORBIDDEN', 'The resume is shared after the candidate accepts a match.')
  } else if (u.role === 'CANDIDATE' && c.userId !== u.id) fail('FORBIDDEN', 'This account cannot do that.')
  const text = `${c.firstName} ${c.lastName}\n${c.currentTitle}, ${c.city}\n${c.user.email}${c.phone ? ` · ${c.phone}` : ''}\n\n${c.headline}\n\n${c.whatIBring ?? ''}\n\n${c.projectProud ?? ''}\n\nSample resume generated in demo mode.`
  return new NextResponse(text, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'content-disposition': `attachment; filename="${c.firstName}-${c.lastName}-resume.txt"`,
    },
  })
})
