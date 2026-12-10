// Mock registry (SEED_DATA §5). All numbers are invented and format-valid. Anything else returns NOT_FOUND.
export const GSTIN_FIXTURES: Record<
  string,
  { status: string; legalName: string; state: string; pan: string }
> = {
  '36AABCN4821K1Z7': {
    status: 'ACTIVE',
    legalName: 'NORTHBRIDGE SYSTEMS PRIVATE LIMITED',
    state: 'Telangana',
    pan: 'AABCN4821K',
  },
  '29AAFCK7315M1ZQ': {
    status: 'ACTIVE',
    legalName: 'KESARI FINTECH PRIVATE LIMITED',
    state: 'Karnataka',
    pan: 'AAFCK7315M',
  },
  '27AADCH2290P1Z2': {
    status: 'ACTIVE',
    legalName: 'HALVORSEN MEDICAL TECHNOLOGIES INDIA PRIVATE LIMITED',
    state: 'Maharashtra',
    pan: 'AADCH2290P',
  },
  '27AAACX0000X1Z5': {
    status: 'CANCELLED',
    legalName: 'TEST CANCELLED TRADERS PRIVATE LIMITED',
    state: 'Maharashtra',
    pan: 'AAACX0000X',
  },
}

export const MCA_FIXTURES: Record<
  string,
  { status: string; name: string; incorporated: string; foreignSubsidiary?: boolean; parent?: string }
> = {
  U72900TG2016PTC110482: {
    status: 'ACTIVE',
    name: 'Northbridge Systems Private Limited',
    incorporated: '2016-04-11',
  },
  U66190KA2021PTC149873: {
    status: 'ACTIVE',
    name: 'Kesari Fintech Private Limited',
    incorporated: '2021-08-02',
  },
  U33100PN2012FTC143377: {
    status: 'ACTIVE',
    name: 'Halvorsen Medical Technologies India Private Limited',
    incorporated: '2012-03-19',
    foreignSubsidiary: true,
    parent: 'Halvorsen Medical AS',
  },
  U74999MH2010PTC000001: {
    status: 'STRIKE_OFF',
    name: 'Test Struck Off Private Limited',
    incorporated: '2010-01-04',
  },
}

export const PAN_FIXTURES: Record<string, { name: string }> = {
  AABCN4821K: { name: 'NORTHBRIDGE SYSTEMS PRIVATE LIMITED' },
}

export const LINKEDIN_FIXTURES: Record<string, { employees: number; domain: string }> = {
  'linkedin.com/company/northbridge-systems-demo': { employees: 180, domain: 'northbridgesystems.example' },
}

export const DPIIT_FIXTURES: Record<string, { name: string; validTo: string }> = {
  DIPP84213: { name: 'Kesari Fintech Private Limited', validTo: '2031-08-01' },
}

export const UDYAM_FIXTURES: Record<string, { name: string }> = {}

export const DUNS_FIXTURES: Record<string, { name: string; city: string; country: string }> = {
  '731245690': { name: 'Halvorsen Medical AS', city: 'Oslo', country: 'Norway' },
  '565118904': { name: 'Al Noor Logistics LLC', city: 'Dubai', country: 'UAE' },
}

export const LICENCE_FIXTURES: Record<
  string,
  { status: string; name: string; authority: string; expiresOn: string }
> = {
  'DED-1048213': {
    status: 'ACTIVE',
    name: 'Al Noor Logistics LLC',
    authority: 'Dubai DET',
    expiresOn: '2027-06-30',
  },
  'RAKDAO-0072291': {
    status: 'ACTIVE',
    name: 'Dunecrest Technologies FZ-LLC',
    authority: 'RAK DAO',
    expiresOn: '2027-11-30',
  },
}
