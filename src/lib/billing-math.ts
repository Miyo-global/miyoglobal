import type { Currency } from './types'

export const roundHalfUp = (x: number) => Math.floor(x + 0.5)

export type TaxLine = { label: string; rateBp: number; amountMinor: number }

/** PRD_08 §7 taxFor. INR: CGST+SGST when the buyer GSTIN starts with 36 (Telangana), else IGST. AED: VAT 5%. */
export function taxFor(currency: Currency, taxId: string | null | undefined, amountMinor: number) {
  if (currency === 'INR') {
    const total = roundHalfUp((amountMinor * 1800) / 10000)
    if (taxId && taxId.startsWith('36')) {
      const half = roundHalfUp((amountMinor * 900) / 10000)
      return {
        type: 'GST' as const,
        rateBp: 1800,
        total: half * 2,
        lines: [
          { label: 'CGST 9%', rateBp: 900, amountMinor: half },
          { label: 'SGST 9%', rateBp: 900, amountMinor: half },
        ],
      }
    }
    return {
      type: 'GST' as const,
      rateBp: 1800,
      total,
      lines: [{ label: 'IGST 18%', rateBp: 1800, amountMinor: total }],
    }
  }
  const total = roundHalfUp((amountMinor * 500) / 10000)
  return {
    type: 'VAT' as const,
    rateBp: 500,
    total,
    lines: [{ label: 'VAT 5%', rateBp: 500, amountMinor: total }],
  }
}

export function daysInMonthUTC(d: Date) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
}

/** Pro-rated upgrade amount for the rest of the month, including today (PRD_08 §7 quoteUpgrade). */
export function proRate(diffMinor: number, at: Date) {
  const days = daysInMonthUTC(at)
  const left = days - at.getUTCDate() + 1
  return { amount: Math.round((diffMinor * left) / days), days, left }
}

export function invoiceNumber(currency: Currency, year: number, n: number) {
  return `${currency === 'INR' ? 'MIYO-IN-' : 'MIYO-AE-'}${year}-${String(n).padStart(5, '0')}`
}

export function luhnValid(num: string) {
  const digits = num.replace(/\D/g, '')
  if (digits.length < 12 || digits.length > 19) return false
  let sum = 0
  let alt = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i])
    if (alt) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
    alt = !alt
  }
  return sum % 10 === 0
}
