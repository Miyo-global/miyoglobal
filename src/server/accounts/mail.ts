import { deliver } from '../email'
import { layout } from '../email/templates'

export { MAIL_SINK } from '../email'

/**
 * Sends one account message (sign-up code, password reset, address change). Throws when it was not
 * accepted, so a code is never reported as sent by mistake. Never queued: codes expire in minutes.
 */
export async function sendAccountMail(m: { to: string; subject: string; text: string }) {
  await deliver(layout({ to: m.to, subject: m.subject, heading: m.subject, body: m.text }))
}
