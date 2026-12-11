import Link from 'next/link'
import { cn } from '@/lib/cn'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { expireDueRecords } from '@/server/services/matching'
import { Card, CompanyMark, EmptyState } from '@/components/ui/Misc'
import { StatusChip, TrustBadge } from '@/components/ui/Chips'
import { TimerChip } from '@/components/ui/TimerChip'
import { MessageSquare } from '@/components/icons'
import { STAGE_LABEL, type Stage } from '@/lib/types'
import { formatTime, zoneFor } from '@/lib/dates'

export const metadata = { title: 'Matches' }

const TAB: Record<string, string[]> = {
  requests: ['REQUESTED'],
  active: ['ACTIVE'],
  past: ['DECLINED', 'EXPIRED', 'CLOSED', 'HIRED'],
}

export default async function CandidateMatches({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const u = await pageUser('CANDIDATE')
  const p = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!p) redirect('/onboarding')
  await expireDueRecords()
  const t = await now()
  const tab = (await searchParams).tab ?? 'requests'
  const counts = Object.fromEntries(
    await Promise.all(
      Object.entries(TAB).map(async ([k, s]) => [
        k,
        await db.match.count({ where: { candidateId: p.id, status: { in: s } } }),
      ]),
    ),
  )
  const rows = await db.match.findMany({
    where: { candidateId: p.id, status: { in: TAB[tab] ?? TAB.requests } },
    include: { company: true, role: true, messages: { orderBy: { createdAt: 'desc' }, take: 1 } },
    orderBy: { updatedAt: 'desc' },
  })
  const unread = await db.message.groupBy({
    by: ['matchId'],
    where: {
      match: { candidateId: p.id },
      readAt: null,
      senderUserId: { not: u.id },
      kind: { not: 'SYSTEM' },
    },
    _count: true,
  })
  const unreadSet = new Set(unread.map((x) => x.matchId))
  return (
    <div className="flex flex-col gap-lg">
      <h1 className="sr-only">Matches</h1>
      <nav aria-label="Match lists" className="grid grid-cols-3 gap-xs rounded-md bg-surface-container p-xs">
        {(
          [
            ['requests', 'Requests', counts.requests],
            ['active', 'Active', counts.active],
            ['past', 'Past', counts.past],
          ] as const
        ).map(([key, label, n]) => (
          <Link
            key={key}
            href={`/c/matches?tab=${key}`}
            aria-current={tab === key ? 'page' : undefined}
            className={cn(
              'flex min-h-[40px] items-center justify-center rounded text-label-md font-semibold',
              tab === key ? 'bg-primary text-on-primary' : 'text-text-secondary hover:text-primary',
            )}
          >
            {label} ({n})
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={MessageSquare}>
            {tab === 'requests'
              ? 'No requests right now. Companies see your pitch before your name.'
              : tab === 'active'
                ? 'No active matches. Accept a request to start a chat.'
                : 'Nothing here yet.'}
          </EmptyState>
        </Card>
      ) : (
        <ul className="flex flex-col gap-md">
          {rows.map((m) => (
            <li key={m.id} data-testid={`match-row-${m.id}`}>
              <Link
                href={`/c/matches/${m.id}`}
                className={cn(
                  'block rounded-md bg-surface-card p-lg',
                  m.status === 'REQUESTED'
                    ? 'border-2 border-brand-gold'
                    : 'border border-outline hover:border-outline-strong',
                )}
              >
                <div className="flex items-start gap-3">
                  <CompanyMark text={m.company.logoMonogram} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-on-surface">{m.company.displayName}</p>
                      <TrustBadge tier={m.company.trustTier} />
                      {unreadSet.has(m.id) && (
                        <span className="h-2 w-2 rounded-full bg-brand-gold" aria-label="Unread" />
                      )}
                    </div>
                    <p className="text-body-sm text-on-surface">{m.role.title}</p>
                    {m.messages[0] && m.status !== 'REQUESTED' && (
                      <p className="mt-1 truncate text-body-sm text-text-secondary">{m.messages[0].body}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {m.status === 'REQUESTED' ? (
                      <TimerChip deadline={m.respondBy.toISOString()} serverNow={t.toISOString()} />
                    ) : (
                      <StatusChip
                        tone={m.status === 'ACTIVE' ? 'success' : m.status === 'HIRED' ? 'gold' : 'neutral'}
                      >
                        {m.status === 'ACTIVE' ? STAGE_LABEL[m.stage as Stage] : m.status.toLowerCase()}
                      </StatusChip>
                    )}
                    {m.messages[0] && (
                      <span className="font-mono text-[12px] text-text-secondary">
                        {formatTime(m.messages[0].createdAt, zoneFor(p.country))}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
