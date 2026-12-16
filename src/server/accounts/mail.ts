import { appendFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { mailTransport } from './config'

export const MAIL_SINK = path.join(process.cwd(), 'storage', 'mail-sink.jsonl')

/** Sends one account message. Throws when it was not accepted, so a code is never reported as sent by mistake. */
export async function sendAccountMail(m: { to: string; subject: string; text: string }) {
  const via = mailTransport()
  if (via === 'sink') {
    await mkdir(path.dirname(MAIL_SINK), { recursive: true })
    await appendFile(MAIL_SINK, `${JSON.stringify({ ...m, at: new Date().toISOString() })}\n`)
    return
  }
  if (via !== 'zeptomail') throw new Error('mail: no transport configured')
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
    }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`mail: provider answered ${res.status}`)
}
