import { NextResponse } from 'next/server'
import { ZodError, type ZodType } from 'zod'
import { AppError, ERROR_STATUS } from '@/lib/errors'

type Ctx<P> = { params: Promise<P> }

export function ok(data: unknown, status = 200) {
  return NextResponse.json({ data }, { status })
}

export function errorResponse(e: unknown) {
  if (e instanceof AppError) {
    return NextResponse.json(
      { error: { code: e.code, message: e.message, ...(e.details ?? {}) } },
      { status: ERROR_STATUS[e.code] ?? 400 },
    )
  }
  if (e instanceof ZodError) {
    const fields: Record<string, string> = {}
    for (const issue of e.issues) fields[issue.path.join('.')] ??= issue.message
    const first = e.issues[0]?.message ?? 'Check the highlighted fields.'
    return NextResponse.json({ error: { code: 'VALIDATION', message: first, fields } }, { status: 422 })
  }
  console.error(e)
  return NextResponse.json(
    {
      error: {
        code: 'SERVER_ERROR',
        message: "We couldn't save that. Your changes are still on this page. Try again.",
      },
    },
    { status: 500 },
  )
}

/** Route handler wrapper: parse → (caller checks session) → service → response; errors become JSON. */
export function route<P = Record<string, string>>(fn: (req: Request, params: P) => Promise<Response>) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      return await fn(req, (await ctx?.params) ?? ({} as P))
    } catch (e) {
      return errorResponse(e)
    }
  }
}

export async function body<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown = {}
  try {
    const text = await req.text()
    raw = text ? JSON.parse(text) : {}
  } catch {
    raw = {}
  }
  return schema.parse(raw)
}

const buckets = new Map<string, number[]>()
/** In-memory limiter: `limit` hits per minute per key (TECH_STACK §8). */
export function rateLimit(key: string, limit = 10) {
  const t = Date.now()
  const hits = (buckets.get(key) ?? []).filter((x) => t - x < 60_000)
  if (hits.length >= limit) throw new AppError('RATE_LIMITED', 'Too many tries. Wait a minute and try again.')
  hits.push(t)
  buckets.set(key, hits)
}

export function clientIp(req: Request) {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
}

export function demoToolsEnabled() {
  return process.env.DEMO_TOOLS_ENABLED === 'true'
}
