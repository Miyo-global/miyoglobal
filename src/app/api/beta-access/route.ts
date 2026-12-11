import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { BETA_COOKIE, BETA_PASS_DAYS, betaGateOn, codeMatches, signBetaPass } from '@/server/auth/beta-gate'
import { clientIp, rateLimit } from '@/server/http'
import { AppError } from '@/lib/errors'

const safeNext = (n: string | null) =>
  n && n.startsWith('/') && !n.startsWith('//') && !n.includes('\\') ? n : '/'

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null)
  if (!form) return NextResponse.redirect(new URL('/beta-access?e=code', req.url), 303)
  const next = safeNext(form.get('next')?.toString() ?? null)
  if (!betaGateOn()) return NextResponse.redirect(new URL(next, req.url), 303)
  try {
    rateLimit(`beta-gate:${clientIp(req)}`, 8)
  } catch (e) {
    if (e instanceof AppError)
      return NextResponse.redirect(
        new URL(`/beta-access?e=rate&next=${encodeURIComponent(next)}`, req.url),
        303,
      )
    throw e
  }
  if (!codeMatches(form.get('code')?.toString().trim() ?? ''))
    return NextResponse.redirect(
      new URL(`/beta-access?e=code&next=${encodeURIComponent(next)}`, req.url),
      303,
    )
  ;(await cookies()).set(BETA_COOKIE, await signBetaPass(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: BETA_PASS_DAYS * 24 * 3600,
  })
  return NextResponse.redirect(new URL(next, req.url), 303)
}
