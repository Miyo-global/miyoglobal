// Enum-like values (DATA_MODEL). Stored as String in SQLite, validated with Zod at the edges.
export const ROLES = ['CANDIDATE', 'RECRUITER', 'ADMIN'] as const
export type UserRole = (typeof ROLES)[number]
export type Country = 'IN' | 'AE'
export type CompanyCountry = 'IN' | 'AE' | 'OTHER'
export type Currency = 'INR' | 'AED'
export type PayPeriod = 'YEAR' | 'MONTH'
export type WorkMode = 'ONSITE' | 'HYBRID' | 'REMOTE'
export const WORK_MODES: WorkMode[] = ['ONSITE', 'HYBRID', 'REMOTE']
export const ROLE_FAMILIES = [
  'ENGINEERING',
  'DATA',
  'DESIGN',
  'PRODUCT',
  'QA',
  'DEVOPS',
  'HEALTHCARE',
  'OPERATIONS',
  'LANGUAGE',
  'OTHER',
] as const
export type RoleFamily = (typeof ROLE_FAMILIES)[number]
export const ROLE_FAMILY_LABEL: Record<RoleFamily, string> = {
  ENGINEERING: 'Engineering',
  DATA: 'Data',
  DESIGN: 'Design',
  PRODUCT: 'Product',
  QA: 'Quality and testing',
  DEVOPS: 'DevOps and cloud',
  HEALTHCARE: 'Healthcare',
  OPERATIONS: 'Operations and logistics',
  LANGUAGE: 'Language services',
  OTHER: 'Other',
}
export type Visibility = 'DRAFT' | 'IN_REVIEW' | 'PUBLISHED' | 'PAUSED'
export type VerifiedBy = 'NONE' | 'EXAM' | 'DESK' | 'CERT'
export type PayBand = 'IN_BAND' | 'STRETCH' | 'OUT_OF_BAND'
export const PAY_BAND_LABEL: Record<PayBand, string> = {
  IN_BAND: 'In-Band',
  STRETCH: 'Stretch',
  OUT_OF_BAND: 'Out-of-Band',
}
export type TrustTier = 'NONE' | 'BASIC' | 'VERIFIED' | 'TRUSTED'
export type VerificationStatus = 'UNVERIFIED' | 'PENDING' | 'MANUAL_REVIEW' | 'VERIFIED' | 'REJECTED'
export const SENIORITIES = ['JUNIOR', 'MID', 'SENIOR', 'LEAD', 'PRINCIPAL'] as const
export const SENIORITY_LABEL: Record<(typeof SENIORITIES)[number], string> = {
  JUNIOR: 'Junior',
  MID: 'Mid-level',
  SENIOR: 'Senior',
  LEAD: 'Lead',
  PRINCIPAL: 'Principal',
}
export const EMPLOYMENT_TYPES = ['FULL_TIME', 'CONTRACT', 'STAFFING_ASSIGNMENT'] as const
export const EMPLOYMENT_LABEL: Record<(typeof EMPLOYMENT_TYPES)[number], string> = {
  FULL_TIME: 'Full-time',
  CONTRACT: 'Contract',
  STAFFING_ASSIGNMENT: 'Staffing assignment',
}
export const WORK_MODE_LABEL: Record<WorkMode, string> = {
  ONSITE: 'onsite',
  HYBRID: 'hybrid',
  REMOTE: 'remote',
}
export type RoleStatus = 'DRAFT' | 'OPEN' | 'PAUSED' | 'CLOSED' | 'FILLED'
export type MatchStatus = 'REQUESTED' | 'ACTIVE' | 'DECLINED' | 'EXPIRED' | 'CLOSED' | 'HIRED'
export const STAGES = ['NEW', 'CHATTING', 'INTERVIEW_SCHEDULED', 'INTERVIEWED', 'OFFER', 'HIRED'] as const
export type Stage = (typeof STAGES)[number] | 'CLOSED'
export const STAGE_LABEL: Record<Stage, string> = {
  NEW: 'New',
  CHATTING: 'Chatting',
  INTERVIEW_SCHEDULED: 'Interview scheduled',
  INTERVIEWED: 'Interviewed',
  OFFER: 'Offer',
  HIRED: 'Hired',
  CLOSED: 'Closed',
}
export type PlanCode = 'FREE' | 'GROWTH' | 'TEAM' | 'ENTERPRISE'
export type PlanFeatures = {
  asyncQuestions?: boolean
  shareLinks?: boolean
  analytics?: boolean
  atsSync?: boolean
  sso?: boolean
}
export const NOTICE_OPTIONS = [0, 15, 30, 45, 60, 90]
export const SKILL_LEVEL_LABEL = ['', 'Learning', 'Working', 'Strong', 'Advanced', 'Expert']
export const FREE_MAIL = [
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'icloud.com',
  'rediffmail.com',
  'proton.me',
]
export const SIZE_BANDS = ['1-10', '11-50', '51-200', '201-1000', '1000+']
