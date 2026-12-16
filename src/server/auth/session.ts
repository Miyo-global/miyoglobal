import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { db } from '../db'
import { fail } from '@/lib/errors'
import { SESSION_COOKIE, SESSION_DAYS, homeFor, signSession, verifySession } from './token'

export async function setSessionCookie(userId: string, role: 'CANDIDATE' | 'RECRUITER' | 'ADMIN') {
  const token = await signSession({ sub: userId, role })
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

export const currentUser = cache(async () => {
  const claims = await verifySession((await cookies()).get(SESSION_COOKIE)?.value)
  // Turning the sample accounts off also ends every sample session.
  if (!claims || process.env.DEMO_LOGIN_ENABLED !== 'true') return null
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

export async function pageUser(
  role?: 'CANDIDATE' | 'RECRUITER' | 'ADMIN',
  opts: { allowOnboarding?: boolean } = {},
) {
  const u = await currentUser()
  if (!u) redirect(`/login?reason=${await signedOutReason()}`)
  if (role && u.role !== role) redirect(homeFor(u.role, u.onboardingStep === 'DONE'))
  if (!opts.allowOnboarding && u.role !== 'ADMIN' && u.onboardingStep !== 'DONE') {
    if (!(u.role === 'CANDIDATE' && u.onboardingStep === 'PROFILE')) redirect('/onboarding')
  }
  return u
}

export async function apiUser(role?: 'CANDIDATE' | 'RECRUITER' | 'ADMIN') {
  const u = await currentUser()
  if (!u) return fail('UNAUTHENTICATED', 'Sign in to continue.')
  if (role && u.role !== role) return fail('FORBIDDEN', 'This account cannot do that.')
  return u
}
