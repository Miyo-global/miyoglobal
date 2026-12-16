import { taxFor } from './billing-math'
import type { Currency } from './types'

export const SELECT_MIN = 3
export const SELECT_MAX = 5
export const SELECT_DAYS = 7
export const SELECT_REMEDY =
  'If we deliver fewer than 3 people who meet your must-haves and agreed to be shown by the due date, we refund the full fee.'
export const SELECT_START =
  'The seven days start when the brief is approved and the payment is confirmed, whichever is later.'

export type SelectTerms = {
  feeMinor: number
  taxMinor: number
  totalMinor: number
  currency: Currency
  minimum: number
  maximum: number
  days: number
  remedy: string
}

export function selectTerms(feeMinor: number, currency: Currency, taxId: string | null): SelectTerms {
  const tax = taxFor(currency, taxId, feeMinor)
  return {
    feeMinor,
    taxMinor: tax.total,
    totalMinor: feeMinor + tax.total,
    currency,
    minimum: SELECT_MIN,
    maximum: SELECT_MAX,
    days: SELECT_DAYS,
    remedy: SELECT_REMEDY,
  }
}

/** What each permission releases. The first is a summary; only the second carries identity and contact. */
export const SHORTLIST_FIELDS = ['pitch', 'screening summary', 'city', 'notice', 'pay fit'] as const
export const INTRODUCTION_FIELDS = [
  'full name',
  'email',
  'phone',
  'LinkedIn',
  'employer names',
  'expected pay',
  'résumé',
] as const
export type PermissionKind = 'SHORTLIST' | 'INTRODUCTION'
