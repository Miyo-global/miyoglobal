import Link from 'next/link'
import { db } from '@/server/db'
import { FilterChip, Toolbar } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { EmptyState, Card } from '@/components/ui/Misc'
import { TimerChip } from '@/components/ui/TimerChip'
import { MessageSquare } from '@/components/icons'
import { cn } from '@/lib/cn'
import { formatTime } from '@/lib/dates'
import { STAGE_LABEL, type Stage } from '@/lib/types'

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
      name: `${m.candidate.firstName} ${m.candidate.lastName}`,
      role: m.role.title,
      stage: m.stage,
      status: m.status,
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
        <Card>
          <EmptyState icon={MessageSquare}>
            No active matches. Requests you send from the deck show up here when candidates accept.
          </EmptyState>
        </Card>
      ) : (
        <ul className="flex flex-col gap-sm">
          {rows.map((m) => (
            <li key={m.id} data-testid={`match-row-${m.id}`}>
              <Link
                href={`/r/matches/${m.id}`}
                className={cn(
                  'block rounded-md border bg-surface-card p-md transition-colors duration-state-change hover:bg-surface-container',
                  m.replyBy ? 'border-brand-gold' : 'border-outline',
                  activeId === m.id && 'ring-1 ring-primary',
                )}
              >
                <div className="flex items-start justify-between gap-md">
                  <div className="min-w-0">
                    <p className="flex items-center gap-sm text-label-lg font-semibold text-primary">
                      {m.name}
                      {m.unread && (
                        <span className="h-2 w-2 rounded-full bg-brand-gold" aria-label="Unread" />
                      )}
                    </p>
                    <p className="text-body-sm text-text-secondary">{m.role}</p>
                    {m.last && <p className="mt-xs line-clamp-1 text-body-sm text-on-surface">{m.last}</p>}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-xs">
                    {m.replyBy ? (
                      <TimerChip deadline={m.replyBy} serverNow={serverNow} />
                    ) : (
                      <StatusChip
                        tone={m.status === 'ACTIVE' ? 'success' : m.status === 'HIRED' ? 'gold' : 'neutral'}
                      >
                        {m.status === 'ACTIVE' ? STAGE_LABEL[m.stage as Stage] : m.status.toLowerCase()}
                      </StatusChip>
                    )}
                    {m.lastAt && (
                      <span className="font-mono text-mono-sm text-text-secondary">
                        {formatTime(m.lastAt)}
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
