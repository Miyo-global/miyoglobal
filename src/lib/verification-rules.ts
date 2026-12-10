import type { CompanyCountry, TrustTier } from './types'

export const ENTITY_TYPES: Record<CompanyCountry, { value: string; label: string }[]> = {
  IN: [
    { value: 'PRIVATE_LTD', label: 'Private limited' },
    { value: 'LLP', label: 'LLP' },
    { value: 'STARTUP_DPIIT', label: 'DPIIT-recognised startup' },
    { value: 'MSME', label: 'MSME (Udyam)' },
    { value: 'MNC_SUBSIDIARY', label: 'Indian subsidiary of a foreign company (MNC)' },
    { value: 'PUBLIC_LTD', label: 'Public limited' },
  ],
  AE: [
    { value: 'UAE_MAINLAND', label: 'Mainland company' },
    { value: 'UAE_FREE_ZONE', label: 'Free-zone company' },
  ],
  OTHER: [{ value: 'FOREIGN', label: 'Foreign company' }],
}

export const ENTITY_LABEL: Record<string, string> = Object.fromEntries(
  Object.values(ENTITY_TYPES)
    .flat()
    .map((e) => [e.value, e.label]),
)

export const MAINLAND_AUTHORITIES = [
  'Dubai DET',
  'Abu Dhabi ADDED',
  'Sharjah SEDD',
  'RAK DED',
  'Ajman DED',
  'UAQ DED',
  'Fujairah',
]
export const FREE_ZONE_AUTHORITIES = [
  'DMCC',
  'JAFZA',
  'DIFC',
  'ADGM',
  'RAK DAO',
  'RAKEZ',
  'Sharjah SAIF',
  'Dubai Silicon Oasis',
  'Other',
]

export type FieldKey =
  | 'gstin'
  | 'cin'
  | 'llpin'
  | 'pan'
  | 'dpiitNumber'
  | 'udyamNumber'
  | 'tradeLicenceNumber'
  | 'licenceAuthority'
  | 'duns'
  | 'parentCompanyName'
  | 'parentDuns'
  | 'linkedinUrl'
  | 'trn'
  | 'registryNumber'
  | 'registryCountry'

export type FieldSpec = {
  key: FieldKey
  label: string
  hint: string
  mono: boolean
  required: boolean
  options?: string[]
}

const F: Record<FieldKey, Omit<FieldSpec, 'required'>> = {
  gstin: { key: 'gstin', label: 'GSTIN', hint: '15 characters, e.g. 36AABCN1234F1Z5', mono: true },
  cin: { key: 'cin', label: 'CIN', hint: '21 characters, e.g. U72900TG2016PTC110482', mono: true },
  llpin: { key: 'llpin', label: 'LLPIN', hint: 'e.g. AAB-1234', mono: true },
  pan: { key: 'pan', label: 'PAN', hint: '10 characters, e.g. AABCN4821K', mono: true },
  dpiitNumber: { key: 'dpiitNumber', label: 'DPIIT recognition number', hint: 'e.g. DIPP84213', mono: true },
  udyamNumber: { key: 'udyamNumber', label: 'Udyam number', hint: 'e.g. UDYAM-KA-03-0012345', mono: true },
  tradeLicenceNumber: {
    key: 'tradeLicenceNumber',
    label: 'Licence number',
    hint: '4 to 20 letters, digits or hyphens',
    mono: true,
  },
  licenceAuthority: {
    key: 'licenceAuthority',
    label: 'Issuing authority',
    hint: 'Who issued the licence',
    mono: false,
  },
  duns: { key: 'duns', label: 'D-U-N-S number', hint: '9 digits', mono: true },
  parentCompanyName: {
    key: 'parentCompanyName',
    label: 'Parent company name',
    hint: 'As registered abroad',
    mono: false,
  },
  parentDuns: { key: 'parentDuns', label: 'Parent D-U-N-S', hint: '9 digits', mono: true },
  linkedinUrl: {
    key: 'linkedinUrl',
    label: 'LinkedIn company page',
    hint: 'e.g. linkedin.com/company/your-company',
    mono: false,
  },
  trn: { key: 'trn', label: 'TRN (VAT)', hint: '15 digits', mono: true },
  registryNumber: {
    key: 'registryNumber',
    label: 'Registry number',
    hint: 'Company registration number',
    mono: true,
  },
  registryCountry: {
    key: 'registryCountry',
    label: 'Registry country',
    hint: 'Country of registration',
    mono: false,
  },
}

const req = (k: FieldKey, extra: Partial<FieldSpec> = {}): FieldSpec => ({
  ...F[k],
  required: true,
  ...extra,
})
const opt = (k: FieldKey, extra: Partial<FieldSpec> = {}): FieldSpec => ({
  ...F[k],
  required: false,
  ...extra,
})

/** PRD_04 §6.1. DPIIT needs GSTIN or CIN: both optional in the form, enforced in validateInputs. */
export function fieldsFor(country: string, entityType: string): FieldSpec[] {
  switch (entityType) {
    case 'PRIVATE_LTD':
    case 'PUBLIC_LTD':
      return [req('gstin'), req('cin'), opt('pan'), opt('linkedinUrl')]
    case 'LLP':
      return [req('gstin'), req('llpin'), opt('pan'), opt('linkedinUrl')]
    case 'STARTUP_DPIIT':
      return [
        opt('gstin'),
        opt('cin'),
        req('dpiitNumber'),
        opt('pan'),
        opt('linkedinUrl'),
        opt('udyamNumber'),
      ]
    case 'MSME':
      return [req('gstin'), req('udyamNumber'), opt('pan'), opt('cin'), opt('linkedinUrl')]
    case 'MNC_SUBSIDIARY':
      return [
        req('gstin'),
        req('cin'),
        req('parentCompanyName'),
        opt('parentDuns'),
        opt('pan'),
        opt('linkedinUrl'),
      ]
    case 'UAE_MAINLAND':
      return [
        req('tradeLicenceNumber', { label: 'Trade licence number' }),
        req('licenceAuthority', { options: MAINLAND_AUTHORITIES }),
        opt('duns'),
        opt('linkedinUrl'),
        opt('trn'),
      ]
    case 'UAE_FREE_ZONE':
      return [
        req('tradeLicenceNumber', { label: 'Licence number' }),
        req('licenceAuthority', { label: 'Free-zone authority', options: FREE_ZONE_AUTHORITIES }),
        opt('duns'),
        opt('linkedinUrl'),
      ]
    default:
      return [req('registryNumber'), req('registryCountry'), opt('duns'), opt('linkedinUrl')]
  }
  void country
}

export const FORMATS: Partial<Record<FieldKey, RegExp>> = {
  gstin: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
  pan: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
  cin: /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/,
  llpin: /^[A-Z]{3}-[0-9]{4}$/,
  udyamNumber: /^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$/,
  dpiitNumber: /^DIPP[0-9]{3,6}$/,
  duns: /^[0-9]{9}$/,
  parentDuns: /^[0-9]{9}$/,
  tradeLicenceNumber: /^[A-Z0-9-]{4,20}$/,
  trn: /^[0-9]{15}$/,
}

/** Specific, human error per field (DESIGN_SYSTEM §8.1 rule 4). Returns null when valid. */
export function formatError(key: FieldKey, value: string): string | null {
  const v = value.trim().toUpperCase()
  if (key === 'gstin') {
    if (v.length !== 15)
      return `A GSTIN has 15 characters: 2-digit state code, 10-character PAN, 3 more. You entered ${v.length}.`
    const state = Number(v.slice(0, 2))
    if (!FORMATS.gstin!.test(v) || state < 1 || state > 38)
      return `${v} isn't a valid GSTIN. Check the state code (01 to 38) and the PAN in characters 3 to 12.`
    return null
  }
  if (key === 'pan' && !FORMATS.pan!.test(v))
    return `A PAN has 10 characters: 5 letters, 4 digits, 1 letter. You entered ${v.length}.`
  if (key === 'cin' && !FORMATS.cin!.test(v))
    return `A CIN has 21 characters, e.g. U72900TG2016PTC110482. You entered ${v.length}.`
  if (key === 'llpin' && !FORMATS.llpin!.test(v))
    return 'An LLPIN looks like AAB-1234: 3 letters, a hyphen, 4 digits.'
  if (key === 'udyamNumber' && !FORMATS.udyamNumber!.test(v))
    return 'A Udyam number looks like UDYAM-KA-03-0012345.'
  if (key === 'dpiitNumber' && !FORMATS.dpiitNumber!.test(v))
    return 'A DPIIT number starts with DIPP followed by 3 to 6 digits.'
  if ((key === 'duns' || key === 'parentDuns') && !FORMATS.duns!.test(v))
    return `A D-U-N-S number has 9 digits. You entered ${v.length}.`
  if (key === 'tradeLicenceNumber' && !FORMATS.tradeLicenceNumber!.test(v))
    return 'Licence numbers have 4 to 20 letters, digits or hyphens.'
  if (key === 'trn' && !FORMATS.trn!.test(v)) return `A TRN has 15 digits. You entered ${v.length}.`
  return null
}

export function panWarning(pan: string): string | null {
  const v = pan.trim().toUpperCase()
  return FORMATS.pan!.test(v) && v[3] !== 'C'
    ? 'The 4th character of a company PAN is usually C. Check it if this is a company.'
    : null
}

export function normaliseName(n: string): string {
  let s = n.toUpperCase()
  s = s.replace(/L\.L\.C\.?/g, 'LLC')
  s = s.replace(/\bPVT\b\.?/g, 'PRIVATE').replace(/\bLTD\b\.?/g, 'LIMITED')
  s = s.replace(/[^A-Z0-9 ]/g, ' ')
  return s.replace(/\s+/g, ' ').trim()
}

export function namesMatch(a: string, b: string): boolean {
  const ta = new Set(normaliseName(a).split(' ').filter(Boolean))
  const tb = new Set(normaliseName(b).split(' ').filter(Boolean))
  const inter = [...ta].filter((t) => tb.has(t)).length
  const union = new Set([...ta, ...tb]).size
  return union > 0 && inter / union >= 0.85
}

export function tierFor(score: number): Exclude<TrustTier, 'NONE'> {
  if (score >= 75) return 'TRUSTED'
  if (score >= 40) return 'VERIFIED'
  return 'BASIC'
}

export const POINTS = {
  IN: { DNS: 10, GSTIN: 25, MCA: 25, PAN: 10, DPIIT: 10, UDYAM: 10, LINKEDIN: 10, MNC_PARENT: 15 },
  AE: { DNS: 10, LINKEDIN: 15, TRADE_LICENCE: 35, DUNS: 25, MNC_PARENT: 15 },
} as const

export const CHECK_LABEL: Record<string, string> = {
  EMAIL_DOMAIN: 'Work email domain',
  DNS: 'Website and domain age',
  GSTIN: 'GST register',
  MCA: 'MCA company register',
  PAN: 'PAN match',
  DPIIT: 'DPIIT startup recognition',
  UDYAM: 'Udyam registration',
  LINKEDIN: 'LinkedIn company page',
  TRADE_LICENCE: 'Trade licence register',
  DUNS: 'D-U-N-S directory',
  MNC_PARENT: 'Parent company link',
}

export const FLAG_LABEL: Record<string, string> = {
  GSTIN_CANCELLED: 'GSTIN cancelled',
  GSTIN_SUSPENDED: 'GSTIN suspended',
  COMPANY_STRUCK_OFF: 'Company struck off',
  COMPANY_DORMANT: 'Company dormant',
  NAME_MISMATCH: 'Name mismatch',
  PAN_MISMATCH: 'PAN mismatch',
  DOMAIN_TOO_NEW: 'Domain too new',
  LICENCE_EXPIRED: 'Licence expired',
  REPORTED_BY_CANDIDATES: 'Reported by candidates',
  ALL_NOT_FOUND: 'Nothing found',
  DUPLICATE_GSTIN: 'GSTIN used by another company',
  CHECK_ERROR: 'A lookup failed',
  STAFFING_NAME: 'Name suggests a staffing firm',
}

/** Plain-words reason for the manual review banner. */
export function flagSentence(flag: string): string {
  switch (flag) {
    case 'NAME_MISMATCH':
      return "The legal name on your GSTIN doesn't match the name you entered."
    case 'GSTIN_CANCELLED':
      return 'The GST register shows this GSTIN as cancelled.'
    case 'GSTIN_SUSPENDED':
      return 'The GST register shows this GSTIN as suspended.'
    case 'COMPANY_STRUCK_OFF':
      return 'The MCA register shows this company as struck off.'
    case 'COMPANY_DORMANT':
      return 'The MCA register shows this company as dormant.'
    case 'PAN_MISMATCH':
      return "The PAN you entered doesn't match the one inside your GSTIN."
    case 'DOMAIN_TOO_NEW':
      return 'Your website domain was registered less than 90 days ago.'
    case 'LICENCE_EXPIRED':
      return 'The trade licence register shows your licence as expired.'
    case 'ALL_NOT_FOUND':
      return "We couldn't find any of the numbers you entered."
    case 'REPORTED_BY_CANDIDATES':
      return 'Candidates have reported this company.'
    case 'DUPLICATE_GSTIN':
      return 'Another company on MIYO already uses this GSTIN.'
    case 'CHECK_ERROR':
      return "One registry lookup didn't respond."
    default:
      return 'Your score is below the automatic approval level.'
  }
}
