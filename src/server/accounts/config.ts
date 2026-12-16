import { SERVERLESS, SHARED_DB } from '../runtime'
import { disposableReason } from '../disposable'

/**
 * Verified accounts are off unless everything they need is in place: the flag, a signing secret, a way to
 * deliver mail and a database that keeps its data. Anything missing closes sign-in; nothing falls back.
 */
export type Provider = 'google' | 'twitter'
type Env = Record<string, string | undefined>

export function mailTransport(env: Env = process.env): 'zeptomail' | 'sink' | null {
  if (env.MAIL_TRANSPORT === 'sink') return disposableReason(env) ? null : 'sink'
  if (env.MAIL_TRANSPORT === 'zeptomail')
    return env.ZEPTOMAIL_API_URL && env.ZEPTOMAIL_API_TOKEN && env.EMAIL_FROM_ADDRESS ? 'zeptomail' : null
  return null
}

/** Names of what is missing, for server logs and the runbook. Never shown on a public page. */
export function accountsMissing(env: Env = process.env, durable = !SERVERLESS || SHARED_DB): string[] {
  const out: string[] = []
  if (env.ACCOUNTS_ENABLED !== 'true') out.push('ACCOUNTS_ENABLED')
  if ((env.ACCOUNT_AUTH_SECRET ?? '').length < 32) out.push('ACCOUNT_AUTH_SECRET')
  if (!env.ACCOUNT_BASE_URL) out.push('ACCOUNT_BASE_URL')
  if (!mailTransport(env)) out.push('MAIL_TRANSPORT')
  if (!durable) out.push('BETA_DATABASE_URL')
  return out
}

export const accountsEnabled = () => accountsMissing().length === 0

export function providerReady(p: Provider, env: Env = process.env) {
  return p === 'google'
    ? !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET)
    : !!(env.X_CLIENT_ID && env.X_CLIENT_SECRET)
}

export const PROVIDER_LABEL: Record<string, string> = {
  credential: 'Email and password',
  google: 'Google',
  twitter: 'X',
}
