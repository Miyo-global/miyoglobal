import { db, type Tx } from '../../db'
import { wants } from '@/lib/notify-prefs'

export type NotifyPayload = { title: string; body: string; href?: string; dedupeKey?: string }

export interface Notifier {
  notify(userId: string, kind: string, payload: NotifyPayload, tx?: Tx): Promise<void>
}

const inapp: Notifier = {
  async notify(userId, kind, p, tx = db) {
    const u = await tx.user.findUnique({ where: { id: userId }, select: { notifyPrefs: true } })
    const prefs = u?.notifyPrefs ?? {}
    if (!wants(prefs, kind, 'inapp')) return
    if (p.dedupeKey) {
      const exists = await tx.notification.findUnique({ where: { dedupeKey: p.dedupeKey } })
      if (exists) return
    }
    await tx.notification.create({
      data: {
        userId,
        kind,
        title: p.title,
        body: p.body,
        href: p.href ?? '',
        dedupeKey: p.dedupeKey ?? null,
      },
    })
    if (
      (process.env.NOTIFY_CHANNELS || 'inapp').includes('email') &&
      wants(prefs, kind, 'email') &&
      process.env.NODE_ENV !== 'production'
    ) {
      console.log(`[notify:email] to=${userId} kind=${kind} ${p.title}`)
    }
  },
}

export const notifier: Notifier = inapp

export async function notifyMany(userIds: string[], kind: string, p: NotifyPayload, tx: Tx = db) {
  for (const id of new Set(userIds)) {
    await notifier.notify(id, kind, { ...p, dedupeKey: p.dedupeKey ? `${p.dedupeKey}:${id}` : undefined }, tx)
  }
}
