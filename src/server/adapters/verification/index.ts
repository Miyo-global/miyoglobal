import { pick } from '../select'
import {
  DPIIT_FIXTURES,
  DUNS_FIXTURES,
  GSTIN_FIXTURES,
  LICENCE_FIXTURES,
  LINKEDIN_FIXTURES,
  MCA_FIXTURES,
  PAN_FIXTURES,
  UDYAM_FIXTURES,
} from './fixtures'

export type Lookup<T> = { found: false } | ({ found: true } & T)

export interface Verifier {
  checkGstin(n: string): Promise<Lookup<{ status: string; legalName: string; state: string; pan: string }>>
  checkMca(n: string): Promise<
    Lookup<{
      status: string
      name: string
      incorporated: string
      foreignSubsidiary?: boolean
      parent?: string
    }>
  >
  checkPan(n: string): Promise<Lookup<{ name: string }>>
  checkDpiit(n: string): Promise<Lookup<{ name: string; validTo: string }>>
  checkUdyam(n: string): Promise<Lookup<{ name: string }>>
  checkTradeLicence(
    n: string,
    authority: string,
  ): Promise<Lookup<{ status: string; name: string; authority: string; expiresOn: string }>>
  checkDuns(n: string): Promise<Lookup<{ name: string; city: string; country: string }>>
  checkDomain(domain: string): Promise<{ exists: boolean; ageDays: number; registered: string }>
  checkLinkedIn(url: string): Promise<Lookup<{ employees: number; domain: string }>>
}

export const MOCK_LATENCY_MS = 600
const wait = () => new Promise((r) => setTimeout(r, MOCK_LATENCY_MS))
function lookup<T extends object>(table: Record<string, T>, key: string): Lookup<T> {
  const hit = table[key]
  return hit ? { found: true, ...hit } : { found: false }
}
const normUrl = (u: string) =>
  u
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '')

const mock: Verifier = {
  async checkGstin(n) {
    await wait()
    return lookup(GSTIN_FIXTURES, n)
  },
  async checkMca(n) {
    await wait()
    return lookup(MCA_FIXTURES, n)
  },
  async checkPan(n) {
    await wait()
    return lookup(PAN_FIXTURES, n)
  },
  async checkDpiit(n) {
    await wait()
    return lookup(DPIIT_FIXTURES, n)
  },
  async checkUdyam(n) {
    await wait()
    return lookup(UDYAM_FIXTURES, n)
  },
  async checkTradeLicence(n) {
    await wait()
    return lookup(LICENCE_FIXTURES, n)
  },
  async checkDuns(n) {
    await wait()
    return lookup(DUNS_FIXTURES, n)
  },
  async checkDomain(domain) {
    await wait()
    if (domain.includes('new')) return { exists: true, ageDays: 12, registered: 'registered 12 days ago' }
    if (domain.endsWith('.example')) return { exists: true, ageDays: 3650, registered: 'registered 2016' }
    return { exists: false, ageDays: 0, registered: 'not found' }
  },
  async checkLinkedIn(url) {
    await wait()
    return lookup(LINKEDIN_FIXTURES, normUrl(url))
  },
}

export const verifier: Verifier = pick('verification', 'VERIFICATION_PROVIDER', mock, {
  kyb: { keyVar: 'KYB_API_KEY' },
})
