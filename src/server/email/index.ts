import { appendFile, mkdir } from 'node:fs/promises'
import { rawDb, type Tx } from '../db'
import path from 'node:path'
import { mailTransport } from '../accounts/config'
import type { Mail } from './templates'

export const MAX_ATTEMPTS = 5
/** Local and CI only: every message is appended here instead of being sent. Refused on hosted builds. */
export const MAIL_SINK = path.join(process.cwd(), 'storage', 'mail-sink.jsonl')

/** Sends one message through the configured transport. Throws unless the provider accepted it. */
export async function deliver(m: Mail) {
  const via = mailTransport()
  if (via === 'sink') {
    await mkdir(path.dirname(MAIL_SINK), { recursive: true })
    await appendFile(
      MAIL_SINK,
      `${JSON.stringify({ to: m.to, subject: m.subject, text: m.text, at: new Date().toISOString() })}\n`,
    )
    return
  }
  if (via !== 'zeptomail') throw new Error('No mail transport is configured.')
  const res = await fetch(process.env.ZEPTOMAIL_API_URL!, {
    method: 'POST',
    headers: {
      authorization: `Zoho-enczapikey ${process.env.ZEPTOMAIL_API_TOKEN}`,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      from: { address: process.env.EMAIL_FROM_ADDRESS, name: process.env.EMAIL_FROM_NAME || 'MIYO Global' },
      to: [{ email_address: { address: m.to } }],
      subject: m.subject,
      textbody: m.text,
      htmlbody: m.html,
    }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`The mail provider answered ${res.status}.`)
}

/** Rendered messages wait here between enqueue and send; the table keeps status, not content. */
const pending = new Map<string, Mail>()

/**
 * Records one delivery (once per dedupe key) and remembers its content for the sender. Returns false when the
 * key was used already, so a retry or a second notify sends nothing twice.
 */
export async function enqueue(
  dedupeKey: string,
  template: string,
  m: Mail,
  userId: string | null,
  tx: Tx = rawDb,
) {
  try {
    const row = await tx.emailDelivery.create({
      data: { dedupeKey, template, to: m.to, subject: m.subject, userId, workspace: 'LIVE' },
    })
    pending.set(row.id, m)
    return true
  } catch (e) {
    if ((e as { code?: string }).code === 'P2002') return false
    throw e
  }
}

/**
 * Sends what is waiting. A message whose content is gone (another server instance rendered it) is marked
 * failed with that reason, and the desk resends from the notification it came from.
 */
export async function flush(ids?: string[]) {
  const rows = await rawDb.emailDelivery.findMany({
    where: {
      status: { in: ['QUEUED', 'FAILED'] },
      attempts: { lt: MAX_ATTEMPTS },
      ...(ids ? { id: { in: ids } } : {}),
    },
    take: 50,
    orderBy: { createdAt: 'asc' },
  })
  let sent = 0
  for (const r of rows) {
    const m = pending.get(r.id) ?? (await rerender(r.dedupeKey, r.to))
    // Claim the row first, so two senders never both send it.
    const claimed = await rawDb.emailDelivery.updateMany({
      where: { id: r.id, status: r.status, attempts: r.attempts },
      data: { status: 'SENDING', attempts: { increment: 1 } },
    })
    if (!claimed.count) continue
    try {
      if (!m) throw new Error('Message content is not available on this server.')
      await deliver(m)
      await rawDb.emailDelivery.update({
        where: { id: r.id },
        data: { status: 'SENT', sentAt: new Date(), lastError: null },
      })
      pending.delete(r.id)
      sent++
    } catch (e) {
      await rawDb.emailDelivery.update({
        where: { id: r.id },
        data: { status: 'FAILED', lastError: (e instanceof Error ? e.message : String(e)).slice(0, 300) },
      })
    }
  }
  return { tried: rows.length, sent }
}

/** Rebuilds a notification email from its notification row, for retries on another instance. */
async function rerender(dedupeKey: string, to: string): Promise<Mail | null> {
  const m = /^n:(.+)$/.exec(dedupeKey)
  if (!m) return null
  const n = await rawDb.notification.findUnique({ where: { id: m[1] } })
  if (!n) return null
  const { notificationMail } = await import('./notify')
  return notificationMail(to, n)
}
