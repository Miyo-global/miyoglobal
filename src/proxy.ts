import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, homeFor, verifySession } from './server/auth/token'
import { BETA_COOKIE, betaGateOn, verifyBetaPass } from './server/auth/beta-gate'

const GUARDS: { prefix: string; role?: 'CANDIDATE' | 'RECRUITER' | 'ADMIN' }[] = [
  { prefix: '/c/', role: 'CANDIDATE' },
  { prefix: '/r/', role: 'RECRUITER' },
  { prefix: '/admin', role: 'ADMIN' },
  { prefix: '/onboarding' },
]

const GATE_OPEN = [
  '/beta-access',
  '/api/beta-access',
  '/api/health',
  '/api/cron/tick',
  '/robots.txt',
  '/favicon.ico',
  '/icon',
]

const OAUTH_CALLBACK = '/api/account/auth/callback/'

/** Cookies are SameSite=Lax already; this also refuses a write that a browser says came from another site. */
function crossOriginWrite(req: NextRequest) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return false
  const origin = req.headers.get('origin')
  if (!origin) return false
  try {
    return new URL(origin).host !== (req.headers.get('x-forwarded-host') ?? req.headers.get('host'))
  } catch {
    return true
  }
}

/** The path and method, for server-side desk-role checks. Always overwritten, so a client cannot supply them. */
function pass(req: NextRequest) {
  const headers = new Headers(req.headers)
  headers.set('x-miyo-path', req.nextUrl.pathname)
  headers.set('x-miyo-method', req.method)
  return NextResponse.next({ request: { headers } })
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  if (pathname.startsWith('/api/') && crossOriginWrite(req))
    return NextResponse.json(
      { error: { code: 'FORBIDDEN', message: 'This request came from another site.' } },
      { status: 403 },
    )
  if (betaGateOn() && !GATE_OPEN.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    if (!(await verifyBetaPass(req.cookies.get(BETA_COOKIE)?.value))) {
      // The beta pass ran out while someone was at Google or X. Drop that answer (its code must not end up in
      // a next= link) and start the sign-in again after they re-enter.
      if (pathname.startsWith(OAUTH_CALLBACK)) {
        const url = new URL('/beta-access', req.url)
        url.searchParams.set('next', '/login?error=restart')
        return NextResponse.redirect(url)
      }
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
  if (!guard) return pass(req)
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
  return pass(req)
}

export const config = {
  // Everything except Next.js build assets and static media files.
  matcher: ['/((?!_next/static|_next/image|.*\\.(?:png|jpg|jpeg|svg|webp|ico|woff2?|mp4|vtt)$).*)'],
}
