import { db } from '../db'
import { track } from '../events'
import { now } from '../clock'
import { fail } from '@/lib/errors'
import { FREE_MAIL } from '@/lib/types'
import { homeFor } from '../auth/token'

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
  if (typeof next !== 'string' || !next.startsWith('/') || next.startsWith('//')) return null
  const prefix = role === 'CANDIDATE' ? '/c/' : role === 'RECRUITER' ? '/r/' : '/admin'
  return next.startsWith(prefix) ? next : null
}

export async function signInUser(userId: string, method: 'quick' | 'email') {
  if (!demoLoginEnabled()) fail('DEMO_LOGIN_DISABLED', 'Sign-in is closed on this build.')
  const u = await db.user.findUnique({ where: { id: userId } })
  if (!u || u.deletedAt) return fail('NOT_FOUND', 'No demo account uses that email.')
  if (u.status === 'SUSPENDED') return fail('ACCOUNT_SUSPENDED', SUSPENDED_MESSAGE)
  await db.user.update({ where: { id: u.id }, data: { lastLoginAt: await now() } })
  await track(
    'auth_login',
    { method, role: u.role, seedKey: u.seedKey ?? undefined },
    { userId: u.id, role: u.role },
  )
  return {
    user: u,
    redirectTo: homeFor(
      u.role,
      u.onboardingStep === 'DONE' || (u.role === 'CANDIDATE' && u.onboardingStep === 'PROFILE'),
    ),
  }
}

export async function signUp(email: string, fullName: string, role: 'CANDIDATE' | 'RECRUITER') {
  if (!demoLoginEnabled()) fail('DEMO_LOGIN_DISABLED', 'Sign-in is closed on this build.')
  const e = email.trim().toLowerCase()
  if (role === 'RECRUITER' && isFreeMail(e))
    fail('FREE_MAIL_DOMAIN', 'Company accounts need a work email, like name@yourcompany.com.')
  if (await db.user.findUnique({ where: { email: e } }))
    fail('EMAIL_TAKEN', 'An account already uses that email. Sign in with it instead.')
  const u = await db.user.create({
    data: {
      email: e,
      fullName: fullName.trim(),
      role,
      onboardingStep: 'ROLE_SETUP',
      country: e.endsWith('.ae') ? 'AE' : 'IN',
    },
  })
  await track('auth_signup', { role }, { userId: u.id, role })
  await track('onboarding_started', { role }, { userId: u.id, role })
  return { user: u, redirectTo: '/onboarding' }
}
