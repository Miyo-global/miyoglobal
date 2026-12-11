import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, homeFor, verifySession } from './server/auth/token'
import { BETA_COOKIE, betaGateOn, verifyBetaPass } from './server/auth/beta-gate'

const GUARDS: { prefix: string; role?: 'CANDIDATE' | 'RECRUITER' | 'ADMIN' }[] = [
  { prefix: '/c/', role: 'CANDIDATE' },
  { prefix: '/r/', role: 'RECRUITER' },
  { prefix: '/admin', role: 'ADMIN' },
  { prefix: '/onboarding' },
]

const GATE_OPEN = ['/beta-access', '/api/beta-access', '/api/health', '/robots.txt', '/favicon.ico', '/icon']

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  if (betaGateOn() && !GATE_OPEN.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    if (!(await verifyBetaPass(req.cookies.get(BETA_COOKIE)?.value))) {
      if (pathname.startsWith('/api/'))
        return NextResponse.json(
          {
            error: {
              code: 'BETA_ACCESS_REQUIRED',
              message: 'This beta is private. Enter the access code first.',
            },
          },
          { status: 401 },
        )
      const url = new URL('/beta-access', req.url)
      url.searchParams.set('next', pathname + search)
      return NextResponse.redirect(url)
    }
  }
  const guard = GUARDS.find((g) => pathname === g.prefix.replace(/\/$/, '') || pathname.startsWith(g.prefix))
  if (!guard) return NextResponse.next()
  const cookie = req.cookies.get(SESSION_COOKIE)?.value
  const claims = await verifySession(cookie)
  if (!claims) {
    const url = new URL('/login', req.url)
    url.searchParams.set('next', pathname + search)
    if (cookie) url.searchParams.set('reason', 'expired')
    return NextResponse.redirect(url)
  }
  if (guard.role && claims.role !== guard.role)
    return NextResponse.redirect(new URL(homeFor(claims.role), req.url))
  return NextResponse.next()
}

export const config = {
  // Everything except Next.js build assets and static media files.
  matcher: ['/((?!_next/static|_next/image|.*\\.(?:png|jpg|jpeg|svg|webp|ico|woff2?|mp4|vtt)$).*)'],
}
