import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { db, liveDb, rawDb } from '../db'
import { accountsEnabled } from '../accounts/config'
import { inWorkspace } from '../workspace'
import { deskAllows, deskArea } from '@/lib/desk-roles'
import { fail } from '@/lib/errors'
import { SESSION_COOKIE, SESSION_DAYS, homeFor, signSession, verifySession } from './token'

export async function setSessionCookie(
  userId: string,
  role: 'CANDIDATE' | 'RECRUITER' | 'ADMIN',
  live?: { sid: string },
) {
  const token = await signSession({
    sub: userId,
    role,
    ...(live ? { ws: 'LIVE' as const, sid: live.sid } : {}),
  })
  const h = await headers()
  const host = h.get('host') ?? ''
  const secure = !host.startsWith('localhost') && !host.startsWith('127.0.0.1')
  ;(await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  })
}

export async function clearSessionCookie() {
  ;(await cookies()).delete(SESSION_COOKIE)
}

/**
 * A verified person's app session is only as good as the verified-account session it was issued for: signing
 * out, a password reset or the desk revoking sessions ends it at once. Desk accounts also need that session to
 * have passed the second factor.
 */
export async function liveSessionUser(sub: string, sid: string) {
  if (!accountsEnabled()) return null
  const s = await rawDb.authSession.findUnique({ where: { id: sid }, include: { user: true } })
  if (!s || s.expiresAt <= new Date() || !s.user.emailVerified) return null
  const user = await inWorkspace('LIVE', () => liveDb.user.findUnique({ where: { id: sub } }))
  if (!user || user.authUserId !== s.userId || user.status !== 'ACTIVE' || user.deletedAt) return null
  if (user.role === 'ADMIN' && !(user.staffRole && (await secondFactorPassed(s.id)))) return null
  return user
}

/** Set when better-auth finished a TOTP or backup-code check that created this session. */
export async function secondFactorPassed(sessionId: string) {
  return (await rawDb.authAudit.count({ where: { action: 'second_factor', detail: sessionId } })) > 0
}

export const currentUser = cache(async () => {
  const claims = await verifySession((await cookies()).get(SESSION_COOKIE)?.value)
  if (!claims) return null
  if (claims.ws === 'LIVE') return liveSessionUser(claims.sub, claims.sid!)
  // Turning the sample accounts off also ends every sample session.
  if (process.env.DEMO_LOGIN_ENABLED !== 'true') return null
  const user = await db.user.findUnique({ where: { id: claims.sub } })
  if (!user || user.status !== 'ACTIVE' || user.deletedAt) return null
  return user
})

/** Why a request with a session cookie has no usable user: the account is suspended, or the session ended. */
export async function signedOutReason(): Promise<'suspended' | 'expired'> {
  const claims = await verifySession((await cookies()).get(SESSION_COOKIE)?.value)
  if (!claims) return 'expired'
  const user = await db.user.findUnique({ where: { id: claims.sub }, select: { status: true } })
  return user?.status === 'SUSPENDED' ? 'suspended' : 'expired'
}

export type SessionUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>

/**
 * Verified desk staff only reach their part of the desk. The sample desk (DEMO) is unrestricted.
 * Runs for every /admin page and /api/admin call through pageUser and apiUser.
 */
async function deskBlocked(u: SessionUser) {
  if (u.role !== 'ADMIN' || u.workspace !== 'LIVE') return false
  const h = await headers()
  const path = h.get('x-miyo-path')
  // The proxy sets this on every request it sees. Without it, only the ops admin gets through.
  if (path === null) return u.staffRole !== 'OPS_ADMIN'
  const area = deskArea(path)
  if (area === null) return false
  const write = !['GET', 'HEAD'].includes(h.get('x-miyo-method') ?? 'GET')
  return !deskAllows(u.staffRole, area, write)
}

export async function pageUser(
  role?: 'CANDIDATE' | 'RECRUITER' | 'ADMIN',
  opts: { allowOnboarding?: boolean } = {},
) {
  const u = await currentUser()
  if (!u) redirect(`/login?reason=${await signedOutReason()}`)
  if (role && u.role !== role) redirect(homeFor(u.role, u.onboardingStep === 'DONE'))
  if (await deskBlocked(u)) redirect('/admin?blocked=1')
  if (!opts.allowOnboarding && u.role !== 'ADMIN' && u.onboardingStep !== 'DONE') {
    if (!(u.role === 'CANDIDATE' && u.onboardingStep === 'PROFILE')) redirect('/onboarding')
  }
  return u
}

export async function apiUser(role?: 'CANDIDATE' | 'RECRUITER' | 'ADMIN') {
  const u = await currentUser()
  if (!u) return fail('UNAUTHENTICATED', 'Sign in to continue.')
  if (role && u.role !== role) return fail('FORBIDDEN', 'This account cannot do that.')
  if (await deskBlocked(u)) return fail('FORBIDDEN', 'Your desk role cannot do that.')
  return u
}
