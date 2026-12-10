import { describe, expect, it } from 'vitest'
import { fitScore, type FitCandidate, type FitRole } from '../fit'
import { payBand } from '../payband'
import { formatMoney, formatLpa, formatPayRange, groupIndian, payToMinor } from '../money'
import { formatDateTime, formatTime, formatRemaining, GST, IST } from '../dates'
import { invoiceNumber, luhnValid, proRate, taxFor } from '../billing-math'
import { computeStrength, nextBestAction } from '../strength'
import { formatError, namesMatch, normaliseName, tierFor } from '../verification-rules'
import { reliabilityFrom } from '../reliability'
import { buildVtt, changeRatio, rankPullQuotes } from '../transcript'

const lpa = (n: number) => payToMinor(n, 'INR', 'LPA')
const role0101: FitRole = {
  city: 'Hyderabad',
  country: 'IN',
  workMode: 'HYBRID',
  noticeMaxDays: 60,
  payMaxMinor: lpa(32),
  payCurrency: 'INR',
  payPeriod: 'YEAR',
  skills: [
    { skillId: 'react', name: 'React', required: true, minLevel: 4 },
    { skillId: 'ts', name: 'TypeScript', required: true, minLevel: 4 },
    { skillId: 'next', name: 'Next.js', required: false, minLevel: 1 },
    { skillId: 'node', name: 'Node.js', required: false, minLevel: 1 },
  ],
}
const cand = (o: Partial<FitCandidate>): FitCandidate => ({
  city: 'Hyderabad',
  country: 'IN',
  openToCountries: ['IN'],
  workModes: ['HYBRID'],
  noticePeriodDays: 30,
  expectedPayMinor: lpa(28),
  expectedPayCurrency: 'INR',
  expectedPayPeriod: 'YEAR',
  skills: [],
  scores: [],
  ...o,
})

describe('payBand (PRD_06 §7.2)', () => {
  const r = { payMaxMinor: lpa(32), payCurrency: 'INR' as const, payPeriod: 'YEAR' as const }
  it('matches the PRD examples', () => {
    expect(payBand({ minor: lpa(28), currency: 'INR', period: 'YEAR' }, r)).toBe('IN_BAND')
    expect(payBand({ minor: lpa(34), currency: 'INR', period: 'YEAR' }, r)).toBe('STRETCH')
    expect(payBand({ minor: lpa(38), currency: 'INR', period: 'YEAR' }, r)).toBe('OUT_OF_BAND')
    expect(payBand({ minor: lpa(10), currency: 'INR', period: 'YEAR' }, r)).toBe('IN_BAND')
  })
  it('converts currency and period', () => {
    const aedRole = { payMaxMinor: 2500000, payCurrency: 'AED' as const, payPeriod: 'MONTH' as const }
    expect(payBand({ minor: 2200000, currency: 'AED', period: 'MONTH' }, aedRole)).toBe('IN_BAND')
    expect(payBand({ minor: lpa(48), currency: 'INR', period: 'YEAR' }, aedRole)).toBe('IN_BAND')
  })
})

describe('fitScore (PRD_06 §7.1)', () => {
  it('scores a strong verified local candidate highly with reasons in order', () => {
    const f = fitScore(
      cand({
        skills: [
          { skillId: 'react', name: 'React', level: 5, verifiedBy: 'EXAM' },
          { skillId: 'ts', name: 'TypeScript', level: 4, verifiedBy: 'EXAM' },
          { skillId: 'next', name: 'Next.js', level: 4, verifiedBy: 'NONE' },
        ],
        scores: [{ type: 'INTERVIEW', score: 86 }],
      }),
      role0101,
    )
    expect(f.band).toBe('IN_BAND')
    expect(f.total).toBe(Math.round(40 + 2.5 + 17.2 + 15 + 12 + 8))
    expect(f.why[0]).toBe('React verified')
    expect(f.why).toHaveLength(3)
  })
  it('gives partial credit and the 8-point default with no scores', () => {
    const f = fitScore(
      cand({ city: 'Pune', skills: [{ skillId: 'react', name: 'React', level: 3, verifiedBy: 'NONE' }] }),
      role0101,
    )
    expect(f.parts.assess).toBe(8)
    expect(f.parts.loc).toBe(9)
    expect(f.parts.skills).toBeCloseTo((40 * 0.4) / 2)
  })
  it('handles notice and location fallbacks', () => {
    expect(fitScore(cand({ noticePeriodDays: 90 }), role0101).parts.notice).toBe(3)
    expect(fitScore(cand({ noticePeriodDays: 120 }), role0101).parts.notice).toBe(0)
    expect(
      fitScore(cand({ city: 'Dubai', country: 'AE', openToCountries: ['AE', 'IN'] }), role0101).parts.loc,
    ).toBe(4)
    expect(
      fitScore(cand({ city: 'Dubai', country: 'AE', openToCountries: ['AE'] }), role0101).parts.loc,
    ).toBe(0)
  })
})

describe('money and time formatting', () => {
  it('uses Indian grouping for INR and Western for AED', () => {
    expect(groupIndian(125000)).toBe('1,25,000')
    expect(formatMoney(12500000, 'INR')).toBe('₹1,25,000')
    expect(formatMoney(1475000, 'INR')).toBe('₹14,750')
    expect(formatMoney(194145, 'AED')).toBe('AED 1,941.45')
    expect(formatLpa(lpa(28))).toBe('₹28 LPA')
    expect(formatLpa(lpa(8.5))).toBe('₹8.5 LPA')
    expect(formatPayRange(lpa(24), lpa(32), 'INR', 'YEAR')).toBe('₹24–32 LPA')
    expect(formatPayRange(1800000, 2500000, 'AED', 'MONTH')).toBe('AED 18,000–25,000 / month')
  })
  it('shows the zone', () => {
    const d = new Date('2026-12-12T08:50:00Z')
    expect(formatTime(d, IST)).toBe('14:20 IST')
    expect(formatTime(new Date('2026-12-12T09:50:00Z'), GST)).toBe('13:50 GST')
    expect(formatDateTime(d, IST)).toBe('12 Dec, 14:20 IST')
    expect(formatRemaining((38 * 60 + 12) * 60_000)).toBe('38h 12m')
    expect(formatRemaining(0)).toBe('Expired')
  })
})

describe('billing math (PRD_08 §14)', () => {
  it('pro-rates a Growth upgrade from Free on 10 Dec 2026', () => {
    const r = proRate(1250000, new Date('2026-12-10T06:00:00Z'))
    expect(r.amount).toBe(887097)
    expect(taxFor('INR', '29AAFCK7315M1ZQ', r.amount)).toMatchObject({
      total: 159677,
      lines: [{ label: 'IGST 18%' }],
    })
  })
  it('splits CGST and SGST for Telangana', () => {
    const t = taxFor('INR', '36AABCN4821K1Z7', 1250000)
    expect(t.lines.map((l) => l.label)).toEqual(['CGST 9%', 'SGST 9%'])
    expect(t.total).toBe(225000)
  })
  it('charges 5% VAT on AED', () => {
    expect(taxFor('AED', null, 184900).total).toBe(9245)
  })
  it('numbers invoices per currency', () => {
    expect(invoiceNumber('INR', 2026, 41)).toBe('MIYO-IN-2026-00041')
    expect(invoiceNumber('AED', 2026, 1)).toBe('MIYO-AE-2026-00001')
  })
  it('checks card numbers with Luhn', () => {
    expect(luhnValid('4242 4242 4242 4242')).toBe(true)
    expect(luhnValid('4000 0000 0000 0002')).toBe(true)
    expect(luhnValid('4242 4242 4242 4241')).toBe(false)
  })
})

describe('verification rules (PRD_04)', () => {
  it('normalises and matches names', () => {
    expect(normaliseName('Northbridge Systems Pvt. Ltd.')).toBe('NORTHBRIDGE SYSTEMS PRIVATE LIMITED')
    expect(namesMatch('NORTHBRIDGE SYSTEMS PRIVATE LIMITED', 'Northbridge Systems Private Limited')).toBe(
      true,
    )
    expect(
      namesMatch(
        'HALVORSEN MEDICAL TECHNOLOGIES INDIA PRIVATE LIMITED',
        'Halvorsen Health Technologies India Pvt Ltd',
      ),
    ).toBe(false)
  })
  it('maps score to tier', () => {
    expect(tierFor(80)).toBe('TRUSTED')
    expect(tierFor(70)).toBe('VERIFIED')
    expect(tierFor(45)).toBe('VERIFIED')
    expect(tierFor(30)).toBe('BASIC')
  })
  it('gives the exact GSTIN length error', () => {
    expect(formatError('gstin', '36AABCN1234F1Z')).toBe(
      'A GSTIN has 15 characters: 2-digit state code, 10-character PAN, 3 more. You entered 14.',
    )
    expect(formatError('gstin', '36AABCN4821K1Z7')).toBeNull()
  })
})

describe('reliability and strength', () => {
  const ok = { companyFirstReplyAt: new Date(1), companyReplyBy: new Date(2) }
  const late = { companyFirstReplyAt: null, companyReplyBy: new Date(2) }
  it('is New below 3 accepted matches', () => {
    expect(reliabilityFrom([ok, ok])).toBeNull()
    expect(reliabilityFrom([ok, ok, ok, ok, late])).toBe(80)
  })
  it('computes profile strength and next action', () => {
    const base = {
      pitchApproved: true,
      headline: 'x',
      whatIBring: 'x',
      projectProud: 'x',
      myJourney: 'x',
      jobCount: 1,
      skillCount: 4,
      anyVerifiedSkill: true,
      certificateCount: 0,
      hasPhoneOrLinkedIn: true,
    }
    expect(computeStrength(base)).toBe(95)
    expect(nextBestAction(base)).toBe('Add a certificate to reach 100%.')
  })
})

describe('transcript helpers', () => {
  it('ranks pull quotes with numbers first', () => {
    expect(
      rankPullQuotes('Hello there. I cut page load from 4 seconds to 1.6 seconds last year. Thanks.')[0],
    ).toContain('4 seconds')
  })
  it('limits transcript edits', () => {
    expect(changeRatio('hello world', 'hello world')).toBe(0)
    expect(changeRatio('hello world', 'helo world')).toBeLessThan(0.1)
  })
  it('builds a VTT file', () => {
    expect(buildVtt(['One. Two.'], [{ key: 'a', label: 'A', startSec: 0, endSec: 20 }])).toContain(
      '00:00:10.000',
    )
  })
})
