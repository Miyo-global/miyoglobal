import { afterEach, describe, expect, it } from 'vitest'
import { betaGateOn, codeMatches, signBetaPass, verifyBetaPass } from '../auth/beta-gate'
import { categoryOf, readPrefs, wants } from '@/lib/notify-prefs'
import { matchStatusLabel } from '@/lib/match-status'

describe('beta access gate', () => {
  afterEach(() => {
    delete process.env.BETA_ACCESS_CODE
  })

  it('is off when no code is configured', () => {
    expect(betaGateOn()).toBe(false)
    expect(codeMatches('')).toBe(false)
  })

  it('accepts only the exact code', () => {
    process.env.BETA_ACCESS_CODE = 'harbour-42'
    expect(betaGateOn()).toBe(true)
    expect(codeMatches('harbour-42')).toBe(true)
    expect(codeMatches('harbour-4')).toBe(false)
    expect(codeMatches('harbour-421')).toBe(false)
    expect(codeMatches('')).toBe(false)
  })

  it('verifies its own pass and rejects forged ones', async () => {
    const pass = await signBetaPass()
    expect(await verifyBetaPass(pass)).toBe(true)
    expect(await verifyBetaPass(undefined)).toBe(false)
    expect(await verifyBetaPass(`${pass}x`)).toBe(false)
    expect(await verifyBetaPass('eyJhbGciOiJub25lIn0.eyJrIjoiYmV0YSJ9.')).toBe(false)
  })
})

describe('notification preferences', () => {
  it('defaults every category on', () => {
    expect(readPrefs({}).matches).toEqual({ inapp: true, email: true })
    expect(readPrefs(null).reviews).toEqual({ inapp: true, email: true })
  })

  it('maps kinds to categories and keeps account notices always on', () => {
    expect(categoryOf('MATCH_REQUESTED')).toBe('matches')
    expect(categoryOf('NEW_MESSAGE')).toBe('messages')
    expect(categoryOf('PLAN_CHANGED')).toBe('account')
    const prefs = { matches: { inapp: false, email: false } }
    expect(wants(prefs, 'MATCH_REQUESTED', 'inapp')).toBe(false)
    expect(wants(prefs, 'NEW_MESSAGE', 'inapp')).toBe(true)
    expect(wants({ matches: { inapp: false, email: false } }, 'DESK_WARNING', 'inapp')).toBe(true)
  })
})

describe('match status labels', () => {
  it('explains why a match ended', () => {
    expect(matchStatusLabel({ status: 'EXPIRED', stage: 'NEW', expiredReason: 'COMPANY_NO_REPLY' })).toBe(
      'Expired · no company reply in 48 hours',
    )
    expect(
      matchStatusLabel({ status: 'EXPIRED', stage: 'NEW', expiredReason: 'CANDIDATE_NO_RESPONSE' }),
    ).toBe('Expired · no candidate answer in 48 hours')
    expect(matchStatusLabel({ status: 'CLOSED', stage: 'NEW', closedReason: 'VERIFICATION_REVOKED' })).toBe(
      'Closed · verification revoked',
    )
    expect(matchStatusLabel({ status: 'ACTIVE', stage: 'CHATTING' })).not.toBe('ACTIVE')
  })
})
