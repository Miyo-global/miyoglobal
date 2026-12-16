import { db } from './db'

type TrackCtx = { userId?: string | null; companyId?: string | null; role?: string | null }

/**
 * Records one product event. `once` is an idempotency key: a retry with the same key is ignored. Every event
 * carries its environment and is marked as sample activity, so it can never be read as real business.
 */
export async function track(
  name: string,
  props: Record<string, unknown> = {},
  ctx: TrackCtx & { once?: string } = {},
) {
  try {
    const data = {
      ...(ctx.once ? { id: `${name}:${ctx.once}` } : {}),
      name,
      userId: ctx.userId ?? null,
      companyId: ctx.companyId ?? null,
      role: ctx.role ?? null,
      props: { ...props, env: process.env.NEXT_PUBLIC_ENV ?? 'local', sample: true } as object,
    }
    await db.event.create({ data })
  } catch (e) {
    if (ctx.once && (e as { code?: string }).code === 'P2002') return
    console.warn('track failed', name, e instanceof Error ? e.message : e)
  }
}
