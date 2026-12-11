import { db } from '@/server/db'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { formatDateTime, formatRemaining, type Zone } from '@/lib/dates'
import { WithdrawRequest } from './WithdrawRequest'

/** Requests the company sent that the candidate has not accepted (pending, declined, expired, withdrawn). */
export async function SentRequests({ companyId, now, zone }: { companyId: string; now: Date; zone: Zone }) {
  const rows = await db.match.findMany({
    where: { companyId, acceptedAt: null },
    include: { candidate: true, role: true },
    orderBy: { requestedAt: 'desc' },
    take: 100,
  })
  const refunds = new Map(
    (
      await db.unlockLedger.findMany({
        where: { companyId, reason: 'REFUND', matchId: { in: rows.map((r) => r.id) } },
      })
    ).map((l) => [l.matchId, l]),
  )
  return (
    <Table label="Sent match requests">
      <thead>
        <tr>
          <Th>Candidate</Th>
          <Th>Role</Th>
          <Th>Sent</Th>
          <Th>Status</Th>
          <Th>Unlock</Th>
          <Th>
            <span className="sr-only">Actions</span>
          </Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((m) => {
          const name = `${m.candidate.firstName} ${m.candidate.lastName.slice(0, 1)}.`
          const left = m.respondBy.getTime() - now.getTime()
          const refund = refunds.get(m.id)
          const status =
            m.status === 'REQUESTED'
              ? {
                  tone: left < 6 * 3600_000 ? 'warning' : 'info',
                  text: `Waiting · ${formatRemaining(left)} left`,
                }
              : m.status === 'DECLINED'
                ? {
                    tone: 'neutral',
                    text: `Declined${m.declineReason ? ` · ${m.declineReason}` : ''}`,
                  }
                : m.status === 'EXPIRED'
                  ? { tone: 'neutral', text: 'Expired · no reply in 48 hours' }
                  : m.closedReason === 'ROLE_CLOSED'
                    ? { tone: 'neutral', text: 'Withdrawn · role closed' }
                    : m.closedReason === 'VERIFICATION_REVOKED'
                      ? { tone: 'neutral', text: 'Withdrawn · verification revoked' }
                      : m.closedReason === 'CANDIDATE_WITHDREW'
                        ? { tone: 'neutral', text: 'Candidate withdrew' }
                        : { tone: 'neutral', text: 'Withdrawn by your team' }
          return (
            <Tr key={m.id}>
              <Td className="font-medium text-primary">{name}</Td>
              <Td>
                {m.role.title} <span className="font-mono text-text-secondary">{m.role.ref}</span>
              </Td>
              <Td className="font-mono">{formatDateTime(m.requestedAt, zone)}</Td>
              <Td>
                <StatusChip tone={status.tone as 'info' | 'warning' | 'neutral'}>{status.text}</StatusChip>
                {m.status === 'REQUESTED' && (
                  <span className="block text-body-sm text-text-secondary">
                    Answer due {formatDateTime(m.respondBy, zone)}
                  </span>
                )}
              </Td>
              <Td>
                {refund ? (
                  <StatusChip tone="success">Refunded</StatusChip>
                ) : m.unlockLedgerId ? (
                  <span className="text-body-sm text-text-secondary">
                    {m.status === 'REQUESTED' ? 'Held' : 'Spent'}
                  </span>
                ) : (
                  <span className="text-body-sm text-text-secondary">Free</span>
                )}
              </Td>
              <Td>
                {m.status === 'REQUESTED' && <WithdrawRequest id={m.id} name={name} role={m.role.title} />}
              </Td>
            </Tr>
          )
        })}
        {!rows.length && (
          <TableEmpty cols={6}>No requests waiting. Requests you send from a deck show here.</TableEmpty>
        )}
      </tbody>
    </Table>
  )
}
