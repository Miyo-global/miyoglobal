import { describe, expect, it } from 'vitest'
import { payments } from '../adapters/payments'

describe('mock payments (beta only, no real money)', () => {
  it('is the mock adapter', () => {
    expect(payments.name).toBe('mock')
  })

  it('accepts the success test card and keeps only the last four digits', async () => {
    const r = await payments.confirm('s1', { method: 'CARD', card: { number: '4242 4242 4242 4242' } })
    expect(r.status).toBe('SUCCEEDED')
    expect(r.handle).toBe('4242')
  })

  it('declines the decline test card', async () => {
    const r = await payments.confirm('s1', { method: 'CARD', card: { number: '4000 0000 0000 0002' } })
    expect(r.status).toBe('FAILED')
  })

  it('refuses any other valid-looking card number', async () => {
    const r = await payments.confirm('s1', { method: 'CARD', card: { number: '5555 5555 5555 4444' } })
    expect(r.status).toBe('FAILED')
    expect(r.fieldError?.message).toContain('test cards only')
    expect(r.handle).toBe('')
  })

  it('leaves bank transfers pending for the desk', async () => {
    const r = await payments.confirm('s1', { method: 'BANK_TRANSFER' })
    expect(r.status).toBe('PENDING')
  })
})
