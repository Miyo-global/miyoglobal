import { STAGE_LABEL, type Stage } from './types'

/** One readable label for a match's state, shared by lists and workspaces. */
export function matchStatusLabel(m: {
  status: string
  stage: string
  expiredReason?: string | null
  closedReason?: string | null
}): string {
  if (m.status === 'ACTIVE') return STAGE_LABEL[m.stage as Stage] ?? m.stage
  if (m.status === 'HIRED') return 'Hired'
  if (m.status === 'REQUESTED') return 'Waiting for the candidate'
  if (m.status === 'DECLINED') return 'Declined'
  if (m.status === 'EXPIRED')
    return m.expiredReason === 'COMPANY_NO_REPLY'
      ? 'Expired · no company reply in 48 hours'
      : 'Expired · no candidate answer in 48 hours'
  if (m.status === 'CLOSED')
    switch (m.closedReason) {
      case 'CANDIDATE_WITHDREW':
        return 'Closed · candidate withdrew'
      case 'COMPANY_WITHDREW':
        return 'Closed · request withdrawn'
      case 'ROLE_CLOSED':
        return 'Closed · role closed'
      case 'VERIFICATION_REVOKED':
        return 'Closed · verification revoked'
      case 'NOT_A_FIT':
        return 'Closed · not a fit'
      case 'NO_RESPONSE':
        return 'Closed · no response'
      default:
        return 'Closed'
    }
  return m.status.charAt(0) + m.status.slice(1).toLowerCase()
}
