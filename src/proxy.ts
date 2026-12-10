import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, homeFor, verifySession } from './server/auth/token'

const GUARDS: { prefix: string; role?: 'CANDIDATE' | 'RECRUITER' | 'ADMIN' }[] = [
  { prefix: '/c/', role: 'CANDIDATE' },
  { prefix: '/r/', role: 'RECRUITER' },
  { prefix: '/admin', role: 'ADMIN' },
  { prefix: '/onboarding' },
]

/** Role guard (AUTH_QUICK_LOGIN §Session). Pages re-check the user against the database. */
export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  const guard = GUARDS.find((g) => pathname === g.prefix.replace(/\/$/, '') || pathname.startsWith(g.prefix))
  if (!guard) return NextResponse.next()
  const claims = await verifySession(req.cookies.get(SESSION_COOKIE)?.value)
  if (!claims) {
    const url = new URL('/login', req.url)
    url.searchParams.set('next', pathname + search)
    return NextResponse.redirect(url)
  }
  if (guard.role && claims.role !== guard.role)
    return NextResponse.redirect(new URL(homeFor(claims.role), req.url))
  return NextResponse.next()
}

export const config = {
  matcher: ['/c/:path*', '/r/:path*', '/admin/:path*', '/admin', '/onboarding/:path*', '/onboarding'],
}
