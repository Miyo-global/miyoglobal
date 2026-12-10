import { NextResponse } from 'next/server'
import { db } from '@/server/db'
import { route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { icsFor, matchForUser } from '@/server/services/chat'
import { fail } from '@/lib/errors'

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const u = await apiUser()
  const iv = await db.interview.findUnique({ where: { id } })
  if (!iv || !iv.chosenSlot) return fail('NOT_FOUND', 'Interview not confirmed yet.')
  const { m } = await matchForUser(u, iv.matchId)
  const title = `Interview: ${m.role.title} · ${m.company.displayName} and ${m.candidate.firstName} ${m.candidate.lastName}`
  return new NextResponse(icsFor({ ...iv, chosenSlot: iv.chosenSlot }, title), {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': `attachment; filename="miyo-interview-${m.role.ref}.ics"`,
    },
  })
})
