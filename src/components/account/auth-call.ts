import { accountErrorText } from '@/lib/account-errors'

/** Calls the account endpoints and turns any failure into one sentence for the person reading it. */
export async function authCall<T = unknown>(
  path: string,
  json?: object,
): Promise<{ data?: T; code?: string; error?: string }> {
  try {
    const res = await fetch(`/api/account/auth${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(json ?? {}),
    })
    const b = (await res.json().catch(() => ({}))) as T & { code?: string }
    if (res.ok) return { data: b }
    const code = res.status === 429 ? 'TOO_MANY_ATTEMPTS' : (b.code ?? 'UNKNOWN')
    return { code, error: accountErrorText(code)! }
  } catch {
    return { code: 'NETWORK', error: 'We could not reach the server. Check your connection and try again.' }
  }
}
