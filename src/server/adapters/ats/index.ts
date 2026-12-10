import { createHmac } from 'node:crypto'
import { pick } from '../select'

export const DEV_ATS_KEY = 'miyo-dev-ats-webhook-key'

export function signWebhook(
  timestamp: number,
  body: string,
  secret = process.env.ATS_WEBHOOK_SECRET || DEV_ATS_KEY,
) {
  return createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex')
}

export interface Ats {
  sendHire(
    payload: object,
    timestamp: number,
  ): Promise<{ status: 'MOCK_SENT' | 'SENT' | 'FAILED'; signature: string; responseCode?: number }>
}

const mock: Ats = {
  async sendHire(payload, timestamp) {
    // No network call in mock mode: the caller stores the payload and signature.
    return { status: 'MOCK_SENT', signature: signWebhook(timestamp, JSON.stringify(payload)) }
  },
}

export const ats: Ats = pick('ats', 'ATS_WEBHOOK_MODE', mock, { live: { keyVar: 'ATS_WEBHOOK_URL' } })
