import { z } from 'zod'
import { db } from '@/server/db'
import { ok, route, body } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { profileForUser } from '@/server/services/pitch'
import { deleteAccount } from '@/server/services/profile'
import { recordRequest } from '@/server/services/privacy'
import { clearSessionCookie } from '@/server/auth/session'
import { fail } from '@/lib/errors'

export const PATCH = route(async (req) => {
  const u = await apiUser('CANDIDATE')
  const p = await profileForUser(u.id)
  const { autoReveal } = await body(req, z.object({ autoReveal: z.boolean() }))
  await db.candidateProfile.update({ where: { id: p.id }, data: { autoReveal } })
  return ok({ autoReveal })
})

export const DELETE = route(async (req) => {
  const u = await apiUser('CANDIDATE')
  const { confirm } = await body(req, z.object({ confirm: z.string() }))
  if (confirm !== 'DELETE') fail('VALIDATION', 'Type DELETE to confirm.')
  await deleteAccount(u.id)
  // Verified people: hidden now, erased by the desk within the period the privacy notice states.
  await recordRequest(u.id, 'ERASURE')
  await clearSessionCookie()
  return ok({ redirectTo: '/login' })
})
