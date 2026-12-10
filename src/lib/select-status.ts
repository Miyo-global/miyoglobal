export const SELECT_STATUS: Record<string, [string, 'neutral' | 'info' | 'warning' | 'success' | 'gold']> = {
  AWAITING_PAYMENT: ['Awaiting payment', 'warning'],
  SUBMITTED: ['Brief received', 'info'],
  IN_PROGRESS: ['Search running', 'info'],
  SHORTLIST_READY: ['Shortlist ready', 'gold'],
  CLOSED: ['Closed', 'neutral'],
  CANCELLED: ['Cancelled', 'neutral'],
}
