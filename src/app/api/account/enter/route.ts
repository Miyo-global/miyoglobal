import { NextResponse, type NextRequest } from 'next/server'
import { accountSession } from '@/server/accounts/auth'
import { enterApp } from '@/server/accounts/bridge'
import { setSessionCookie } from '@/server/auth/session'

/** Turns a verified-account sign-in into an app session in the verified workspace. GET so OAuth can land here. */
export async function GET(req: NextRequest) {
  const s = await accountSession(req.headers)
  if (!s) return NextResponse.redirect(new URL('/login', req.url))
  const r = await enterApp(
    s.user as typeof s.user & { intent?: string | null; twoFactorEnabled?: boolean | null },
    s.session.id,
    req.nextUrl.searchParams.get('next'),
  )
  if (r.kind === 'redirect') return NextResponse.redirect(new URL(r.to, req.url))
  await setSessionCookie(r.userId, r.role, { sid: s.session.id })
  return NextResponse.redirect(new URL(r.to, req.url))
}
