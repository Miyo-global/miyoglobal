import { db } from './db'

type TrackCtx = { userId?: string | null; companyId?: string | null; role?: string | null }

/** Append-only analytics event. Never throws into the caller. */
export async function track(name: string, props: Record<string, unknown> = {}, ctx: TrackCtx = {}) {
  try {
    await db.event.create({
      data: {
        name,
        userId: ctx.userId ?? null,
        companyId: ctx.companyId ?? null,
        role: ctx.role ?? null,
        props: props as object,
      },
    })
  } catch (e) {
    console.warn('track failed', name, e instanceof Error ? e.message : e)
  }
}
