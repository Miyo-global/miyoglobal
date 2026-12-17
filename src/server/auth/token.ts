import { SignJWT, jwtVerify } from 'jose'

export const SESSION_COOKIE = 'miyo_session'
export const SESSION_DAYS = 7

const key = () => new TextEncoder().encode(sessionSecret())

/** Hosted builds refuse to run on the public development secret. */
export function sessionSecret() {
  const s = process.env.SESSION_SECRET
  if (process.env.VERCEL && (!s || s.length < 32))
    throw new Error('SESSION_SECRET must be set (32+ characters).')
  return s || 'dev-only-session-secret-change-me-please-32'
}

/** ws LIVE marks a verified person's session; sid is the verified-account session it is bound to. */
export type SessionClaims = {
  sub: string
  role: 'CANDIDATE' | 'RECRUITER' | 'ADMIN'
  ws?: 'LIVE'
  sid?: string
}

export async function signSession(c: SessionClaims) {
  return new SignJWT({ role: c.role, ...(c.ws ? { ws: c.ws, sid: c.sid } : {}) })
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
    const live = payload.ws === 'LIVE' && typeof payload.sid === 'string'
    return {
      sub: payload.sub,
      role: payload.role as SessionClaims['role'],
      ...(live ? { ws: 'LIVE' as const, sid: payload.sid as string } : {}),
    }
  } catch {
    return null
  }
}

export function homeFor(role: string, onboardingDone = true) {
  if (role === 'ADMIN') return '/admin'
  if (!onboardingDone) return '/onboarding'
  return role === 'CANDIDATE' ? '/c/home' : '/r/home'
}
