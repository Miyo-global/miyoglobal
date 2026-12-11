export type ApiError = {
  code: string
  message: string
  fields?: Record<string, string>
  [k: string]: unknown
}

/** A signed-in page whose session ended sends the person to sign in again, then back here. */
function sessionEnded() {
  if (typeof window === 'undefined') return
  const here = window.location.pathname + window.location.search
  if (!/^\/(c|r|admin|onboarding)(\/|$)/.test(window.location.pathname)) return
  window.location.href = `/login?reason=expired&next=${encodeURIComponent(here)}`
}

export async function api<T = unknown>(
  url: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<{ data?: T; error?: ApiError; status: number }> {
  const { json, ...rest } = init
  try {
    const res = await fetch(url, {
      ...rest,
      method: rest.method ?? (json !== undefined ? 'POST' : 'GET'),
      headers:
        json !== undefined ? { 'content-type': 'application/json', ...(rest.headers ?? {}) } : rest.headers,
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    })
    const text = await res.text()
    const parsed = text ? (JSON.parse(text) as { data?: T; error?: ApiError }) : {}
    if (res.status === 401 && parsed.error?.code === 'UNAUTHENTICATED') sessionEnded()
    return { ...parsed, status: res.status }
  } catch {
    return {
      error: {
        code: 'NETWORK',
        message: "We couldn't reach the server. Check your connection and try again.",
      },
      status: 0,
    }
  }
}
