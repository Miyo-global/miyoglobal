import { db, type Tx } from '../../db'
import { wants } from '@/lib/notify-prefs'
import { emailNotification } from '../../email/notify'

export type NotifyPayload = { title: string; body: string; href?: string; dedupeKey?: string }

export interface Notifier {
  notify(userId: string, kind: string, payload: NotifyPayload, tx?: Tx): Promise<void>
}

const inapp: Notifier = {
  async notify(userId, kind, p, tx = db) {
    const u = await tx.user.findUnique({
      where: { id: userId },
      select: { notifyPrefs: true, email: true, workspace: true, seedKey: true, deletedAt: true },
    })
    const prefs = u?.notifyPrefs ?? {}
    if (!wants(prefs, kind, 'inapp')) return
    if (p.dedupeKey) {
      const exists = await tx.notification.findUnique({ where: { dedupeKey: p.dedupeKey } })
      if (exists) return
    }
    const n = await tx.notification.create({
      data: {
        userId,
        kind,
        title: p.title,
        body: p.body,
        href: p.href ?? '',
        dedupeKey: p.dedupeKey ?? null,
      },
    })
    // Email only ever goes to verified people: never to a sample or legacy address.
    if (u && u.workspace === 'LIVE' && !u.seedKey && !u.deletedAt && wants(prefs, kind, 'email'))
      await emailNotification({ id: userId, email: u.email }, n, tx === db ? undefined : tx)
  },
}

export const notifier: Notifier = inapp

export async function notifyMany(userIds: string[], kind: string, p: NotifyPayload, tx: Tx = db) {
  for (const id of new Set(userIds)) {
    await notifier.notify(id, kind, { ...p, dedupeKey: p.dedupeKey ? `${p.dedupeKey}:${id}` : undefined }, tx)
  }
}
