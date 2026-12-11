import { luhnValid } from '@/lib/billing-math'
import { pick } from '../select'

export type PayMethod = 'CARD' | 'UPI' | 'BANK_TRANSFER'
export type ConfirmInput = { method: PayMethod; card?: { number: string }; vpa?: string }
export type ConfirmResult = {
  status: 'SUCCEEDED' | 'FAILED' | 'PENDING'
  reason?: string
  handle: string
  providerRef: string
  fieldError?: { field: string; message: string }
}

export interface Payments {
  name: string
  confirm(sessionId: string, input: ConfirmInput): Promise<ConfirmResult>
  refund(paymentRef: string): Promise<{ ok: true }>
}

const ref = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 10).toUpperCase()}`

// The beta never charges real money: only these published test numbers are accepted.
const TEST_CARDS = ['4242424242424242', '4000000000000002']

const mock: Payments = {
  name: 'mock',
  async confirm(_sessionId, input) {
    if (input.method === 'CARD') {
      const digits = (input.card?.number ?? '').replace(/\D/g, '')
      const last4 = digits.slice(-4)
      if (!luhnValid(digits))
        return {
          status: 'FAILED',
          handle: last4,
          providerRef: '',
          fieldError: { field: 'number', message: "That card number isn't valid. Check the 16 digits." },
        }
      if (!TEST_CARDS.includes(digits))
        return {
          status: 'FAILED',
          handle: '',
          providerRef: '',
          fieldError: {
            field: 'number',
            message: 'This beta takes test cards only. Use 4242 4242 4242 4242.',
          },
        }
      if (digits === '4000000000000002')
        return { status: 'FAILED', reason: 'Card declined by bank', handle: last4, providerRef: ref('pay') }
      return { status: 'SUCCEEDED', handle: last4, providerRef: ref('pay') }
    }
    if (input.method === 'UPI') {
      const vpa = (input.vpa ?? '').trim().toLowerCase()
      if (!/^[a-z0-9._-]+@[a-z0-9]+$/.test(vpa))
        return {
          status: 'FAILED',
          handle: vpa,
          providerRef: '',
          fieldError: { field: 'vpa', message: 'A UPI ID looks like name@bank.' },
        }
      await new Promise((r) => setTimeout(r, 2000))
      if (vpa === 'failure@miyo')
        return {
          status: 'FAILED',
          reason: 'UPI request declined in the app',
          handle: vpa,
          providerRef: ref('upi'),
        }
      return { status: 'SUCCEEDED', handle: vpa, providerRef: ref('upi') }
    }
    return { status: 'PENDING', handle: 'Bank transfer', providerRef: ref('bank') }
  },
  async refund() {
    return { ok: true }
  },
}

/**
 * The beta never talks to a real payment gateway: every charge, refund and transfer is simulated.
 * A live provider can implement `Payments` later and be selected here behind PAYMENTS_PROVIDER.
 */
export const payments: Payments = pick('payments', 'PAYMENTS_PROVIDER', mock)
