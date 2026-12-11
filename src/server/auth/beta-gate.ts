import { SignJWT, jwtVerify } from 'jose'

/**
 * Optional private-testing boundary for the hosted beta. When BETA_ACCESS_CODE is set, every page and
 * API needs a signed pass cookie that the /beta-access form issues after the shared code is entered.
 * Unset (local, CI), the gate is off.
 */
export const BETA_COOKIE = 'miyo_beta_pass'
export const BETA_PASS_DAYS = 14

const key = () =>
  new TextEncoder().encode(
    `${process.env.SESSION_SECRET || 'dev-only-session-secret-change-me-please-32'}:beta-pass`,
  )

export function betaGateOn() {
  return !!process.env.BETA_ACCESS_CODE
}

export async function signBetaPass() {
  return new SignJWT({ k: 'beta' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${BETA_PASS_DAYS}d`)
    .sign(key())
}

export async function verifyBetaPass(token: string | undefined) {
  if (!token) return false
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ['HS256'] })
    return payload.k === 'beta'
  } catch {
    return false
  }
}

/** Constant-time comparison so the code can't be guessed character by character from timing. */
export function codeMatches(given: string) {
  const want = process.env.BETA_ACCESS_CODE ?? ''
  const a = new TextEncoder().encode(given)
  const b = new TextEncoder().encode(want)
  let diff = a.length ^ b.length
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0)
  return want.length > 0 && diff === 0
}
