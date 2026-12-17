/**
 * What each verified MIYO desk role may open. The sample desk is one fictional person and sees everything in
 * the sample workspace; verified staff get only their part. Checked on the server for every /admin page and
 * /api/admin call (session.ts), and used to hide navigation they cannot use.
 */
export type StaffRole = 'OPS_ADMIN' | 'RECRUITER' | 'VERIFIER' | 'FINANCE'
export const STAFF_ROLES: StaffRole[] = ['OPS_ADMIN', 'RECRUITER', 'VERIFIER', 'FINANCE']
export const STAFF_LABEL: Record<StaffRole, string> = {
  OPS_ADMIN: 'Operations administrator',
  RECRUITER: 'Recruiter',
  VERIFIER: 'Verification reviewer',
  FINANCE: 'Finance operator',
}

const ALL: StaffRole[] = STAFF_ROLES
const RULES: { path: RegExp; read: StaffRole[]; write?: StaffRole[] }[] = [
  { path: /^select\/[^/]+\/(external-payment|payment-request|refund)/, read: ['OPS_ADMIN', 'FINANCE'] },
  { path: /^select(\/|$)/, read: ['OPS_ADMIN', 'RECRUITER', 'FINANCE'], write: ['OPS_ADMIN', 'RECRUITER'] },
  { path: /^(pitches|assessments|certificates|reports)(\/|$)/, read: ['OPS_ADMIN', 'RECRUITER', 'VERIFIER'] },
  {
    path: /^(verification|companies)(\/|$)/,
    read: ['OPS_ADMIN', 'VERIFIER', 'FINANCE'],
    write: ['OPS_ADMIN', 'VERIFIER'],
  },
  { path: /^(payments|plans)(\/|$)/, read: ['OPS_ADMIN', 'FINANCE'] },
  { path: /^(overview|analytics|emails)?(\/|$)/, read: ALL, write: ['OPS_ADMIN'] },
]

/** `area` is the path after /admin/ or /api/admin/, without a leading slash. Anything not listed is ops only. */
export function deskAllows(role: string | null | undefined, area: string, write: boolean) {
  if (!role || !STAFF_ROLES.includes(role as StaffRole)) return false
  const r = RULES.find((x) => x.path.test(area))
  const who = r ? (write ? (r.write ?? r.read) : r.read) : ['OPS_ADMIN']
  return who.includes(role as StaffRole)
}

export function deskArea(pathname: string) {
  const m = /^\/(?:api\/)?admin\/?(.*)$/.exec(pathname)
  return m ? m[1] : null
}
