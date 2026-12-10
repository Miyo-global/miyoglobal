import { SignJWT, jwtVerify } from 'jose'

export const SESSION_COOKIE = 'miyo_session'
export const SESSION_DAYS = 7

const key = () =>
  new TextEncoder().encode(process.env.SESSION_SECRET || 'dev-only-session-secret-change-me-please-32')

export type SessionClaims = { sub: string; role: 'CANDIDATE' | 'RECRUITER' | 'ADMIN' }

export async function signSession(c: SessionClaims) {
  return new SignJWT({ role: c.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(c.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(key())
}

export async function verifySession(token: string | undefined): Promise<SessionClaims | null> {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ['HS256'] })
    if (!payload.sub || typeof payload.role !== 'string') return null
    return { sub: payload.sub, role: payload.role as SessionClaims['role'] }
  } catch {
    return null
  }
}

export function homeFor(role: string, onboardingDone = true) {
  if (role === 'ADMIN') return '/admin'
  if (!onboardingDone) return '/onboarding'
  return role === 'CANDIDATE' ? '/c/home' : '/r/home'
}
