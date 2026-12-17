import { db } from '@/server/db'
import { Send } from '@/components/icons'
import { StatusChip, type Tone } from '@/components/ui/Chips'
import { EmptyState, RowList } from '@/components/ui/Misc'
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
  const view = rows.map((m) => {
    const name = `${m.candidate.firstName} ${m.candidate.lastName.slice(0, 1)}.`
    const left = m.respondBy.getTime() - now.getTime()
    const refund = refunds.get(m.id)
    const status: { tone: Tone; text: string } =
      m.status === 'REQUESTED'
        ? { tone: left < 6 * 3600_000 ? 'warning' : 'info', text: `Waiting · ${formatRemaining(left)} left` }
        : m.status === 'DECLINED'
          ? { tone: 'neutral', text: `Declined${m.declineReason ? ` · ${m.declineReason}` : ''}` }
          : m.status === 'EXPIRED'
            ? { tone: 'neutral', text: 'Expired · no reply in 48 hours' }
            : m.closedReason === 'ROLE_CLOSED'
              ? { tone: 'neutral', text: 'Withdrawn · role closed' }
              : m.closedReason === 'VERIFICATION_REVOKED'
                ? { tone: 'neutral', text: 'Withdrawn · verification revoked' }
                : m.closedReason === 'CANDIDATE_WITHDREW'
                  ? { tone: 'neutral', text: 'Candidate withdrew' }
                  : { tone: 'neutral', text: 'Withdrawn by your team' }
    const unlock = refund
      ? { tone: 'success' as Tone, text: 'Unlock refunded' }
      : m.unlockLedgerId
        ? { tone: 'neutral' as Tone, text: m.status === 'REQUESTED' ? 'Unlock held' : 'Unlock spent' }
        : { tone: 'neutral' as Tone, text: 'No unlock used' }
    return { m, name, status, unlock }
  })
  const groups = [
    { key: 'waiting', title: 'Waiting for an answer', list: view.filter((r) => r.m.status === 'REQUESTED') },
    {
      key: 'done',
      title: 'Declined, expired or withdrawn',
      list: view.filter((r) => r.m.status !== 'REQUESTED'),
    },
  ].filter((g) => g.list.length)
  if (!rows.length)
    return <EmptyState icon={Send}>No requests waiting. Requests you send from a deck show here.</EmptyState>
  return (
    <div className="space-y-xl">
      <p className="text-body-sm text-text-secondary">
        An unlock is held while a candidate decides. It comes back if they do not answer within 48 hours; a
        decline or a withdrawal keeps it spent.
      </p>
      {groups.map((g) => (
        <section key={g.key} aria-labelledby={`sent-${g.key}`}>
          <h2
            id={`sent-${g.key}`}
            className="flex items-center gap-sm font-heading text-title-lg text-primary"
          >
            {g.title}
            <span className="tabular text-label-md text-text-secondary">{g.list.length}</span>
          </h2>
          <RowList className="mt-md" label={g.title}>
            {g.list.map(({ m, name, status, unlock }) => (
              <li key={m.id} className="flex flex-wrap items-center gap-x-lg gap-y-sm px-lg py-md sm:px-xl">
                <div className="min-w-0 flex-1 basis-[220px]">
                  <p className="font-heading text-title-md text-primary">{name}</p>
                  <p className="text-body-sm text-text-secondary">
                    {m.role.title} · {m.role.ref} · sent {formatDateTime(m.requestedAt, zone)}
                  </p>
                  {m.status === 'REQUESTED' && (
                    <p className="text-body-sm text-on-surface">
                      Answer due {formatDateTime(m.respondBy, zone)}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-sm">
                  <StatusChip tone={status.tone}>{status.text}</StatusChip>
                  <StatusChip tone={unlock.tone}>{unlock.text}</StatusChip>
                  {m.status === 'REQUESTED' && <WithdrawRequest id={m.id} name={name} role={m.role.title} />}
                </div>
              </li>
            ))}
          </RowList>
        </section>
      ))}
    </div>
  )
}
