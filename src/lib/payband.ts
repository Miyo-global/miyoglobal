import type { Currency, PayBand, PayPeriod } from './types'

export const DEFAULT_INR_PER_AED = 22.7

type Pay = { minor: number; currency: Currency; period: PayPeriod }

/** Convert a pay amount into the role's currency and period (PRD_06 §7.2). */
export function toRoleUnits(
  pay: Pay,
  roleCurrency: Currency,
  rolePeriod: PayPeriod,
  inrPerAed = DEFAULT_INR_PER_AED,
) {
  let v = pay.minor
  if (pay.currency !== roleCurrency) v = pay.currency === 'AED' ? v * inrPerAed : v / inrPerAed
  if (pay.period !== rolePeriod) v = pay.period === 'YEAR' ? v / 12 : v * 12
  return v
}

export function payBand(
  candidate: Pay,
  role: { payMaxMinor: number; payCurrency: Currency; payPeriod: PayPeriod },
  inrPerAed = DEFAULT_INR_PER_AED,
): PayBand {
  const exp = toRoleUnits(candidate, role.payCurrency, role.payPeriod, inrPerAed)
  if (exp <= role.payMaxMinor) return 'IN_BAND'
  if (exp <= role.payMaxMinor * 1.15) return 'STRETCH'
  return 'OUT_OF_BAND'
}
