// Small client fetch helper: returns { data } or { error } without throwing on 4xx.
export type ApiError = {
  code: string
  message: string
  fields?: Record<string, string>
  [k: string]: unknown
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
