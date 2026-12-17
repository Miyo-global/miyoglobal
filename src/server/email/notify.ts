import { after } from 'next/server'
import { EMAIL_TEMPLATES, layout, type Mail } from './templates'
import { enqueue, flush } from './index'
import type { Tx } from '../db'

export function notificationMail(
  to: string,
  n: { kind: string; title: string; body: string; href: string },
): Mail {
  return layout({
    to,
    subject: n.title,
    heading: n.title,
    body: n.body,
    link: n.href || '/',
    cta: 'Open in MIYO',
  })
}

/**
 * Called by the notifier for a verified person. Queues the email copy of an in-app notification and sends
 * it after the response (or right away outside a request).
 */
export async function emailNotification(
  user: { id: string; email: string },
  n: { id: string; kind: string; title: string; body: string; href: string },
  tx?: Tx,
) {
  const template = EMAIL_TEMPLATES[n.kind]
  if (!template) return
  // Queued in the caller's transaction, so it exists exactly when the notification does.
  const queued = await enqueue(`n:${n.id}`, template, notificationMail(user.email, n), user.id, tx)
  if (!queued) return
  try {
    after(() => flush().then(() => undefined))
  } catch {
    // Outside a request (tests, scripts). Inside a transaction the sender waits for the next flush.
    if (!tx) await flush()
  }
}
