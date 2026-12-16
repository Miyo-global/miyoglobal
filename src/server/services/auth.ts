import { db } from '../db'
import { track } from '../events'
import { now } from '../clock'
import { fail } from '@/lib/errors'
import { FREE_MAIL } from '@/lib/types'
import { homeFor } from '../auth/token'
import { isPersona } from '../seed/personas'

export const SUSPENDED_MESSAGE = 'This account is paused by the MIYO desk. Write to beta@miyoglobal.com.'

export function demoLoginEnabled() {
  return process.env.DEMO_LOGIN_ENABLED === 'true'
}

export function emailDomain(email: string) {
  return email.split('@')[1]?.toLowerCase() ?? ''
}

export function isFreeMail(email: string) {
  return FREE_MAIL.includes(emailDomain(email))
}

export function safeNext(next: unknown, role: string) {
  if (typeof next !== 'string' || !/^\/(?![/\\])/.test(next) || /[\\\s]/.test(next)) return null
  const prefix = role === 'CANDIDATE' ? '/c/' : role === 'RECRUITER' ? '/r/' : '/admin'
  return next.startsWith(prefix) ? next : null
}

/** Signs in as one of the fixed sample people. Anyone else, seeded or not, is refused. */
export async function signInPersona(seedKey: string) {
  if (!demoLoginEnabled()) fail('DEMO_LOGIN_DISABLED', 'The sample accounts are closed on this build.')
  const u = isPersona(seedKey) ? await db.user.findUnique({ where: { seedKey } }) : null
  if (!u || u.deletedAt) return fail('NO_DEMO_ACCOUNT', 'That is not one of the sample accounts.')
  if (u.status === 'SUSPENDED') return fail('ACCOUNT_SUSPENDED', SUSPENDED_MESSAGE)
  await db.user.update({ where: { id: u.id }, data: { lastLoginAt: await now() } })
  await track('auth_login', { method: 'quick', role: u.role, seedKey }, { userId: u.id, role: u.role })
  return {
    user: u,
    redirectTo: homeFor(
      u.role,
      u.onboardingStep === 'DONE' || (u.role === 'CANDIDATE' && u.onboardingStep === 'PROFILE'),
    ),
  }
}
