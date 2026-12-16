import { NextResponse } from 'next/server'
import { route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { requireRecruiter } from '@/server/services/company'
import { textPdf } from '@/lib/pdf'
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
        OR: [{ closedReason: null }, { closedReason: { not: 'CANDIDATE_WITHDREW' } }],
      },
    })
    if (!m) fail('FORBIDDEN', 'The resume is shared after the candidate accepts a match.')
  } else if (u.role === 'CANDIDATE' && c.userId !== u.id) fail('FORBIDDEN', 'This account cannot do that.')
  const pdf = textPdf([
    `${c.firstName} ${c.lastName}`,
    `${c.currentTitle}, ${c.city}`,
    [c.user.email, c.phone].filter(Boolean).join('  |  '),
    '',
    c.headline,
    '',
    c.whatIBring ?? '',
    '',
    c.projectProud ?? '',
    '',
    'Sample résumé of a fictional person.',
  ])
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      'content-type': 'application/pdf',
      'cache-control': 'private, no-store',
      'content-disposition': `attachment; filename="resume-${c.id.slice(-6)}.pdf"`,
    },
  })
})
