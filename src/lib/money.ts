import type { Currency, PayPeriod } from './types'

/** Indian digit grouping: 125000 -> "1,25,000". */
export function groupIndian(n: number): string {
  const s = Math.abs(Math.trunc(n)).toString()
  if (s.length <= 3) return s
  const last3 = s.slice(-3)
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')
  return `${rest},${last3}`
}

export function groupWestern(n: number): string {
  return Math.abs(Math.trunc(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/** Minor units to display. Decimals only when there are paise/fils, unless `decimals` forces them. */
export function formatMoney(minor: number, currency: Currency, opts: { decimals?: boolean } = {}): string {
  const neg = minor < 0 ? '-' : ''
  const abs = Math.abs(minor)
  const major = Math.floor(abs / 100)
  const frac = abs % 100
  const showFrac = opts.decimals ?? frac !== 0
  const fracStr = showFrac ? `.${frac.toString().padStart(2, '0')}` : ''
  if (currency === 'INR') return `${neg}₹${groupIndian(major)}${fracStr}`
  return `${neg}AED ${groupWestern(major)}${fracStr}`
}

/** INR per year in lakh: 2800000_00 paise -> "₹28 LPA". */
export function formatLpa(minorPerYear: number): string {
  const lakh = minorPerYear / 100 / 100000
  const s = Number.isInteger(lakh) ? String(lakh) : lakh.toFixed(1).replace(/\.0$/, '')
  return `₹${s} LPA`
}

export function lakhNumber(minorPerYear: number): string {
  const lakh = minorPerYear / 100 / 100000
  return Number.isInteger(lakh) ? String(lakh) : lakh.toFixed(1).replace(/\.0$/, '')
}

/** A role's band as shown to candidates: "₹24–32 LPA", "AED 18,000–25,000 / month". */
export function formatPayRange(min: number, max: number, currency: Currency, period: PayPeriod): string {
  if (currency === 'INR' && period === 'YEAR') return `₹${lakhNumber(min)}–${lakhNumber(max)} LPA`
  if (currency === 'INR') return `₹${groupIndian(min / 100)}–${groupIndian(max / 100)} / month`
  const unit = period === 'MONTH' ? ' / month' : ' / year'
  return `AED ${groupWestern(min / 100)}–${groupWestern(max / 100)}${unit}`
}

/** A candidate's expected pay: "₹28 LPA", "AED 22,000 / month". */
export function formatExpectedPay(minor: number, currency: Currency, period: PayPeriod): string {
  if (currency === 'INR' && period === 'YEAR') return formatLpa(minor)
  return `${formatMoney(minor, currency)} / ${period === 'MONTH' ? 'month' : 'year'}`
}

/** PRD_05 §7 payToMinor. */
export function payToMinor(amount: number, currency: Currency, unit: 'LPA' | 'MONTH' | 'YEAR'): number {
  if (currency === 'INR' && unit === 'LPA') return Math.round(amount * 100000 * 100)
  return Math.round(amount * 100)
}

export function minorToInput(minor: number, currency: Currency, period: PayPeriod): number {
  if (currency === 'INR' && period === 'YEAR') return minor / 100 / 100000
  return minor / 100
}
