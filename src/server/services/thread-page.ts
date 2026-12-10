import { db, json } from '../db'
import { now } from '../clock'
import { expireDueRecords } from './matching'
import { interviewsFor, matchForUser, threadMessages } from './chat'
import { recruiterContext, tierTooltip } from './company'
import { formatDateTime, zoneFor } from '@/lib/dates'
import type { SessionUser } from '../auth/session'

export async function threadPageData(user: SessionUser, id: string) {
  await expireDueRecords()
  const { m, side } = await matchForUser(user, id, { allowRequested: true })
  const t = await now()
  const messages = m.acceptedAt || side !== 'COMPANY' ? await threadMessages(user, id) : []
  const interviews = await interviewsFor(id)
  const ctx = user.role === 'RECRUITER' ? await recruiterContext(user.id) : null
  const checks = await db.verificationCheck.findMany({
    where: { case: { companyId: m.companyId, status: { in: ['AUTO_PASSED', 'APPROVED'] } } },
  })
  const vqUsed = await db.message.count({ where: { matchId: id, kind: 'VIDEO_QUESTION' } })
  const viewerZone =
    side === 'CANDIDATE'
      ? m.candidate.country === 'AE'
        ? 'AE'
        : 'IN'
      : m.company.country === 'AE'
        ? 'AE'
        : 'IN'
  const otherZone =
    side === 'CANDIDATE'
      ? m.company.country === 'AE'
        ? 'AE'
        : 'IN'
      : m.candidate.country === 'AE'
        ? 'AE'
        : 'IN'
  const closedText: Record<string, string> = {
    CLOSED:
      m.closedReason === 'CANDIDATE_WITHDREW'
        ? `${m.candidate.firstName} withdrew from this role. The chat is read-only.`
        : 'This conversation is closed. The chat is read-only.',
    EXPIRED:
      m.expiredReason === 'COMPANY_NO_REPLY'
        ? `This match expired because ${m.company.displayName} didn't reply within 48 hours.`
        : 'This request expired.',
    HIRED: 'Hired. Congratulations from the MIYO desk.',
    DECLINED: 'This request was declined.',
  }
  return {
    m,
    side,
    t,
    messages,
    interviews,
    tierTooltip: tierTooltip(m.company.trustTier, checks),
    readOnly: m.status === 'ACTIVE' ? null : (closedText[m.status] ?? null),
    replyBy:
      side !== 'CANDIDATE' && m.status === 'ACTIVE' && !m.companyFirstReplyAt && m.companyReplyBy
        ? m.companyReplyBy.toISOString()
        : null,
    replyBanner: m.companyReplyBy
      ? `${m.candidate.firstName} ${m.candidate.lastName} accepted. Send your first message by ${formatDateTime(m.companyReplyBy, zoneFor(m.company.country))} to keep your Reliability score.`
      : null,
    viewerZone: viewerZone as 'IN' | 'AE',
    otherZone: otherZone as 'IN' | 'AE',
    videoQuestions: {
      allowed: side === 'DESK' || !!ctx?.features.asyncQuestions,
      lockText:
        side === 'COMPANY' && !ctx?.features.asyncQuestions
          ? 'Video questions are on Growth and Team.'
          : null,
      used: vqUsed,
    },
    canPropose: side === 'DESK' || !!ctx?.hasSeat,
    asyncQuestions: json<string[]>(m.role.asyncQuestions, []),
  }
}
