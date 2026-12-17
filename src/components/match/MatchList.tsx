import { matchName } from '@/server/serializers/candidate'
import { matchStatusLabel } from '@/lib/match-status'
import Link from 'next/link'
import { db } from '@/server/db'
import { FilterChip, Toolbar } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { EmptyState, RowList } from '@/components/ui/Misc'
import { TimerChip } from '@/components/ui/TimerChip'
import { MessageSquare } from '@/components/icons'
import { cn } from '@/lib/cn'
import { formatTime } from '@/lib/dates'

export async function matchListData(companyId: string, f: { role?: string; stage?: string; due?: string }) {
  const rows = await db.match.findMany({
    where: {
      companyId,
      acceptedAt: { not: null },
      ...(f.role ? { roleId: f.role } : {}),
      ...(f.stage ? { stage: f.stage } : {}),
      ...(f.due
        ? { status: 'ACTIVE', companyFirstReplyAt: null }
        : { status: { in: ['ACTIVE', 'HIRED', 'CLOSED', 'EXPIRED'] } }),
    },
    include: { candidate: true, role: true, messages: { orderBy: { createdAt: 'desc' }, take: 1 } },
    orderBy: { updatedAt: 'desc' },
  })
  const roles = await db.role.findMany({ where: { companyId }, select: { id: true, title: true } })
  const unread = new Set(
    (
      await db.message.findMany({
        where: { match: { companyId }, readAt: null, senderUserId: { not: null }, kind: { not: 'SYSTEM' } },
        include: { match: { include: { candidate: true } } },
      })
    )
      .filter((x) => x.senderUserId === x.match.candidate.userId)
      .map((x) => x.matchId),
  )
  return {
    rows: rows.map((m) => ({
      id: m.id,
      name: matchName(m),
      role: m.role.title,
      stage: m.stage,
      status: m.status,
      label: matchStatusLabel(m),
      last: m.messages[0]?.body ?? '',
      lastAt: m.messages[0]?.createdAt.toISOString() ?? null,
      replyBy:
        m.status === 'ACTIVE' && !m.companyFirstReplyAt && m.companyReplyBy
          ? m.companyReplyBy.toISOString()
          : null,
      unread: unread.has(m.id),
    })),
    roles,
  }
}

type Row = Awaited<ReturnType<typeof matchListData>>['rows'][number]

function MatchRow({ m, serverNow, active }: { m: Row; serverNow: string; active?: boolean }) {
  return (
    <li data-testid={`match-row-${m.id}`}>
      <Link
        href={`/r/matches/${m.id}`}
        aria-current={active ? 'true' : undefined}
        className="flex items-start gap-md px-lg py-md transition-colors duration-fast hover:bg-surface sm:px-xl"
      >
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-sm font-heading text-title-md text-primary">
            <span className="truncate">{m.name}</span>
            {m.unread && (
              <span className="size-2 shrink-0 rounded-full bg-brand-gold" role="img" aria-label="Unread" />
            )}
          </p>
          <p className="text-body-sm text-text-secondary">{m.role}</p>
          {m.last && <p className="mt-xs line-clamp-1 text-body-sm text-on-surface">{m.last}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-xs">
          {m.replyBy ? (
            <TimerChip deadline={m.replyBy} serverNow={serverNow} />
          ) : (
            <StatusChip tone={m.status === 'ACTIVE' ? 'success' : m.status === 'HIRED' ? 'gold' : 'neutral'}>
              <span className="max-w-[18ch] truncate sm:max-w-none">{m.label}</span>
            </StatusChip>
          )}
          {m.lastAt && (
            <span className="tabular text-label-sm text-text-secondary">{formatTime(m.lastAt)}</span>
          )}
        </div>
      </Link>
    </li>
  )
}

/** Matches in three plain groups: replies you owe, conversations in progress, and history. */
export function MatchList({
  rows,
  roles,
  serverNow,
  filters,
  activeId,
  compact,
}: Awaited<ReturnType<typeof matchListData>> & {
  serverNow: string
  filters?: { role?: string; stage?: string; due?: string }
  activeId?: string
  compact?: boolean
}) {
  const groups = [
    {
      key: 'due',
      title: 'Reply due',
      note: 'They accepted. Send your first message before the timer runs out or the match expires.',
      list: rows.filter((m) => m.replyBy),
    },
    {
      key: 'active',
      title: 'Active conversations',
      note: null,
      list: rows.filter((m) => !m.replyBy && m.status === 'ACTIVE'),
    },
    {
      key: 'history',
      title: 'Hired and closed',
      note: 'Read-only. Withdrawn, expired and closed matches stay here for your records.',
      list: rows.filter((m) => m.status !== 'ACTIVE'),
    },
  ].filter((g) => g.list.length)
  return (
    <div>
      {!compact && (
        <Toolbar count={`${rows.length} ${rows.length === 1 ? 'match' : 'matches'}`}>
          <FilterChip href="/r/matches" active={!filters?.role && !filters?.stage && !filters?.due}>
            All
          </FilterChip>
          <FilterChip href="/r/matches?due=1" active={!!filters?.due}>
            Reply due
          </FilterChip>
          {roles.map((r) => (
            <FilterChip key={r.id} href={`/r/matches?role=${r.id}`} active={filters?.role === r.id}>
              {r.title}
            </FilterChip>
          ))}
        </Toolbar>
      )}
      {rows.length === 0 ? (
        <EmptyState icon={MessageSquare}>
          No active matches. Requests you send from the deck show up here when candidates accept.
        </EmptyState>
      ) : (
        <div className="space-y-xl">
          {groups.map((g) => (
            <section key={g.key} aria-labelledby={`matches-${g.key}`}>
              <h2
                id={`matches-${g.key}`}
                className="flex items-center gap-sm font-heading text-title-lg text-primary"
              >
                {g.key === 'due' && <span className="size-2 rounded-full bg-brand-gold" aria-hidden />}
                {g.title}
                <span className="tabular text-label-md text-text-secondary">{g.list.length}</span>
              </h2>
              {g.note && <p className="mt-xs text-body-sm text-text-secondary">{g.note}</p>}
              <RowList className={cn('mt-md', g.key === 'due' && 'border-brand-gold')} label={g.title}>
                {g.list.map((m) => (
                  <MatchRow key={m.id} m={m} serverNow={serverNow} active={activeId === m.id} />
                ))}
              </RowList>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
