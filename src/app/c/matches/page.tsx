import Link from 'next/link'
import { cn } from '@/lib/cn'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { expireDueRecords } from '@/server/services/matching'
import { CompanyMark, EmptyState, RowList } from '@/components/ui/Misc'
import { StatusChip, TrustBadge } from '@/components/ui/Chips'
import { TimerChip } from '@/components/ui/TimerChip'
import { MessageSquare } from '@/components/icons'
import { matchStatusLabel } from '@/lib/match-status'
import { formatDateTime, formatTime, zoneFor } from '@/lib/dates'

export const metadata = { title: 'Matches' }

const GROUPS = [
  {
    key: 'requests',
    title: 'Waiting for your answer',
    note: 'Companies see your pitch, not your name. Accept to share your details, or decline.',
    statuses: ['REQUESTED'],
    empty: 'No requests right now. Companies see your pitch before your name.',
  },
  {
    key: 'active',
    title: 'Conversations',
    note: null,
    statuses: ['ACTIVE'],
    empty: 'No active matches. Accept a request to start a chat.',
  },
  {
    key: 'past',
    title: 'History',
    note: 'Declined, expired, withdrawn and closed matches. Read-only.',
    statuses: ['DECLINED', 'EXPIRED', 'CLOSED', 'HIRED'],
    empty: null,
  },
] as const

export default async function CandidateMatches() {
  const u = await pageUser('CANDIDATE')
  const p = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!p) redirect('/onboarding')
  await expireDueRecords()
  const t = await now()
  const zone = zoneFor(p.country)
  const rows = await db.match.findMany({
    where: { candidateId: p.id, status: { in: GROUPS.flatMap((g) => [...g.statuses]) } },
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
  const groups = GROUPS.map((g) => ({
    ...g,
    list: rows.filter((m) => (g.statuses as readonly string[]).includes(m.status)),
  }))
  return (
    <div className="mx-auto flex w-full max-w-[820px] flex-col gap-xl">
      <header>
        <h1 className="sr-only font-heading text-h1 text-primary lg:not-sr-only">Matches</h1>
        <p className="text-body-md text-text-secondary lg:mt-sm">
          Times are shown in {zone.label}. Your name and contact stay hidden until you accept.
        </p>
      </header>
      {groups.map((g) =>
        !g.list.length && !g.empty ? null : (
          <section key={g.key} id={g.key} aria-labelledby={`h-${g.key}`} className="scroll-mt-xl">
            <h2 id={`h-${g.key}`} className="flex items-center gap-sm font-heading text-h2 text-primary">
              {g.key === 'requests' && g.list.length > 0 && (
                <span className="size-2 rounded-full bg-brand-gold" aria-hidden />
              )}
              {g.title}
              <span className="tabular text-label-md text-text-secondary">{g.list.length}</span>
            </h2>
            {g.note && g.list.length > 0 && (
              <p className="mt-xs text-body-sm text-text-secondary">{g.note}</p>
            )}
            {!g.list.length ? (
              <EmptyState icon={MessageSquare} className="mt-md py-xl">
                {g.empty}
              </EmptyState>
            ) : (
              <RowList label={g.title} className={cn('mt-md', g.key === 'requests' && 'border-brand-gold')}>
                {g.list.map((m) => (
                  <li key={m.id} data-testid={`match-row-${m.id}`}>
                    <Link
                      href={`/c/matches/${m.id}`}
                      className="flex items-start gap-md px-lg py-md transition-colors duration-fast hover:bg-surface sm:px-xl"
                    >
                      <CompanyMark text={m.company.logoMonogram} size={40} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-sm gap-y-xs">
                          <p className="font-heading text-title-md text-primary">{m.company.displayName}</p>
                          <TrustBadge tier={m.company.trustTier} />
                          {unreadSet.has(m.id) && (
                            <span
                              className="size-2 rounded-full bg-brand-gold"
                              role="img"
                              aria-label="Unread"
                            />
                          )}
                        </div>
                        <p className="text-body-sm text-on-surface">{m.role.title}</p>
                        {m.status === 'REQUESTED' ? (
                          <p className="mt-xs text-body-sm text-text-secondary">
                            Answer by {formatDateTime(m.respondBy, zone)}
                          </p>
                        ) : (
                          m.messages[0] && (
                            <p className="mt-xs line-clamp-1 text-body-sm text-text-secondary">
                              {m.messages[0].body}
                            </p>
                          )
                        )}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-xs">
                        {m.status === 'REQUESTED' ? (
                          <TimerChip deadline={m.respondBy.toISOString()} serverNow={t.toISOString()} />
                        ) : (
                          <StatusChip
                            tone={
                              m.status === 'ACTIVE' ? 'success' : m.status === 'HIRED' ? 'gold' : 'neutral'
                            }
                          >
                            <span className="max-w-[14ch] truncate sm:max-w-none">{matchStatusLabel(m)}</span>
                          </StatusChip>
                        )}
                        {m.messages[0] && m.status !== 'REQUESTED' && (
                          <span className="tabular text-label-sm text-text-secondary">
                            {formatTime(m.messages[0].createdAt, zone)}
                          </span>
                        )}
                      </div>
                    </Link>
                  </li>
                ))}
              </RowList>
            )}
          </section>
        ),
      )}
    </div>
  )
}
