/** Notification categories a person can tune. Account and security notices are always delivered. */
export const NOTIFY_CATEGORIES = [
  {
    key: 'matches',
    label: 'Match requests and decisions',
    help: 'New requests, accepted, declined, expired or withdrawn matches.',
  },
  { key: 'messages', label: 'Messages', help: 'New chat messages and reply reminders.' },
  { key: 'interviews', label: 'Interviews', help: 'Interview times proposed, picked or changed.' },
  {
    key: 'reviews',
    label: 'Reviews by the MIYO desk',
    help: 'Pitch, assessment, certificate and verification decisions.',
  },
] as const

export type NotifyCategory = (typeof NOTIFY_CATEGORIES)[number]['key'] | 'account'
export type NotifyPrefs = Record<Exclude<NotifyCategory, 'account'>, { inapp: boolean; email: boolean }>

const KIND_CATEGORY: Record<string, NotifyCategory> = {
  MATCH_REQUESTED: 'matches',
  MATCH_ACTIVE: 'matches',
  MATCH_EXPIRED: 'matches',
  MATCH_CLOSED: 'matches',
  MATCH_WITHDRAWN: 'matches',
  HIRED: 'matches',
  NEW_MESSAGE: 'messages',
  REPLY_DUE_SOON: 'messages',
  INTERVIEW_PROPOSED: 'interviews',
  SELECT_INTERVIEW: 'interviews',
  PITCH_REVIEWED: 'reviews',
  ASSESSMENT_REVIEWED: 'reviews',
  CERTIFICATE_REVIEWED: 'reviews',
  VERIFICATION_DECIDED: 'reviews',
}

export function categoryOf(kind: string): NotifyCategory {
  return KIND_CATEGORY[kind] ?? 'account'
}

export function readPrefs(raw: unknown): NotifyPrefs {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<
    string,
    { inapp?: unknown; email?: unknown }
  >
  const out = {} as NotifyPrefs
  for (const c of NOTIFY_CATEGORIES) {
    const v = r[c.key] ?? {}
    out[c.key] = { inapp: v.inapp !== false, email: v.email !== false }
  }
  return out
}

export function wants(raw: unknown, kind: string, channel: 'inapp' | 'email'): boolean {
  const cat = categoryOf(kind)
  if (cat === 'account') return true
  return readPrefs(raw)[cat][channel]
}
