import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { PageHeader, EmptyState, DefList } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { ActionButton } from '@/components/admin/ActionButton'
import { ChevronRight, Flag, Lock } from '@/components/icons'
import Link from 'next/link'
import { now } from '@/server/clock'
import { formatDateTime, relativeAge } from '@/lib/dates'
import { cn } from '@/lib/cn'

export const metadata = { title: 'Reports' }

const REASON: Record<string, string> = {
  SPAM: 'spam',
  FAKE_COMPANY: 'fake company',
  INAPPROPRIATE: 'inappropriate behaviour',
  OTHER: 'other',
}
/** Reports that can hurt a candidate (a fake employer, harassment) are looked at first. */
const HIGH = ['FAKE_COMPANY', 'INAPPROPRIATE']
const DAY_MS = 24 * 36e5

export default async function Reports({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const sp = await searchParams
  const t = await now()
  const rows = await db.report.findMany({ orderBy: [{ status: 'desc' }, { createdAt: 'desc' }] })
  const users = Object.fromEntries(
    (await db.user.findMany({ where: { id: { in: rows.map((r) => r.reporterUserId) } } })).map((u) => [
      u.id,
      u.fullName,
    ]),
  )
  const detail = await Promise.all(
    rows.map(async (r) => {
      if (r.targetType === 'COMPANY')
        return (await db.company.findUnique({ where: { id: r.targetId } }))?.displayName ?? 'Unknown company'
      if (r.targetType === 'CANDIDATE') {
        const c = await db.candidateProfile.findUnique({ where: { id: r.targetId } })
        return c ? `${c.firstName} ${c.lastName}` : 'Unknown candidate'
      }
      const m = await db.message.findUnique({ where: { id: r.targetId } })
      return m ? `Message: "${m.body.slice(0, 160)}"` : 'Message removed'
    }),
  )
  const idx = Math.max(
    0,
    rows.findIndex((r) => r.id === sp.id),
  )
  const r = rows[idx]
  const open = rows.filter((x) => x.status === 'OPEN').length
  const reason = (x: (typeof rows)[number]) => REASON[x.reason] ?? x.reason.toLowerCase().replace(/_/g, ' ')
  const high = (x: (typeof rows)[number]) => HIGH.includes(x.reason)
  const late = (x: (typeof rows)[number]) =>
    x.status === 'OPEN' && t.getTime() - x.createdAt.getTime() > DAY_MS
  const nextOpen = rows.find((x, i) => i !== idx && x.status === 'OPEN')
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Moderation and report queue" kicker="Review">
        Fake companies, off-platform payment requests and inappropriate messages. Decide each one with a
        reason; every action is kept in the audit log. <span className="tabular">{open}</span> open.
      </PageHeader>
      {!r ? (
        <EmptyState icon={Flag}>No reports.</EmptyState>
      ) : (
        <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(240px,320px)_minmax(0,1fr)]">
          <nav
            aria-label="Reports"
            className="min-w-0 overflow-hidden rounded-xl border border-outline bg-surface-card"
          >
            <p className="border-b border-outline px-lg py-md text-label-sm text-text-secondary">
              Reports · <span className="tabular">{rows.length}</span> · open first
            </p>
            <ul className="divide-y divide-outline">
              {rows.map((x, i) => (
                <li key={x.id}>
                  <Link
                    href={`/admin/reports?id=${x.id}`}
                    aria-current={i === idx ? 'true' : undefined}
                    className={cn(
                      'flex flex-col gap-xs border-l-4 px-lg py-md hover:bg-surface',
                      i === idx ? 'border-brand-gold bg-surface' : 'border-transparent',
                    )}
                  >
                    <span className="flex items-start justify-between gap-md">
                      <span className="min-w-0 font-heading text-title-md text-primary first-letter:uppercase">
                        {reason(x)}
                      </span>
                      <span className="tabular shrink-0 text-label-sm text-text-secondary">
                        {x.status === 'OPEN' ? relativeAge(t.getTime() - x.createdAt.getTime()) : 'closed'}
                      </span>
                    </span>
                    <span className="text-body-sm text-text-secondary">
                      {x.targetType.toLowerCase()} · REP-{x.id.slice(-4).toUpperCase()}
                    </span>
                    {x.status === 'OPEN' && (high(x) || late(x)) && (
                      <span className="flex flex-wrap gap-xs">
                        {high(x) && <StatusChip tone="danger">High priority</StatusChip>}
                        {late(x) && <StatusChip tone="warning">Over a day old</StatusChip>}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <section className="flex min-w-0 flex-col gap-lg rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]">
            <header className="flex flex-wrap items-start justify-between gap-md">
              <div className="min-w-0">
                <h2 className="font-heading text-h2 text-primary">
                  Report #REP-{r.id.slice(-4).toUpperCase()}
                </h2>
                <p className="mt-xs text-body-sm text-text-secondary">
                  <span className="first-letter:uppercase">{reason(r)}</span> · {r.targetType.toLowerCase()}{' '}
                  reported by {users[r.reporterUserId] ?? 'a user'} · {formatDateTime(r.createdAt)}
                </p>
              </div>
              <span className="flex flex-wrap gap-xs">
                {r.status === 'OPEN' && high(r) && <StatusChip tone="danger">High priority</StatusChip>}
                <StatusChip tone={r.status === 'OPEN' ? 'warning' : 'neutral'}>
                  {r.status === 'OPEN' ? 'Open' : r.status.toLowerCase()}
                </StatusChip>
              </span>
            </header>
            <DefList
              items={[
                ['Reported', detail[idx]],
                ['Reporter', users[r.reporterUserId] ?? 'Unknown'],
                [
                  'Received',
                  `${formatDateTime(r.createdAt)} · ${relativeAge(t.getTime() - r.createdAt.getTime())}`,
                ],
              ]}
            />
            <div className="min-w-0 rounded-lg border border-outline bg-surface p-lg">
              <p className="flex items-center gap-sm text-label-md font-semibold text-text-secondary">
                <Lock size={14} strokeWidth={2} aria-hidden /> Protected evidence · desk only
              </p>
              {r.details ? (
                <p className="mt-sm break-words font-heading text-quote text-primary">
                  &ldquo;{r.details}&rdquo;
                </p>
              ) : (
                <p className="mt-sm text-body-md text-text-secondary">The reporter added no details.</p>
              )}
              {r.actionNote && (
                <p className="mt-sm break-words text-body-sm text-text-secondary">
                  Desk note: {r.actionNote}
                </p>
              )}
            </div>
            {r.status === 'OPEN' ? (
              <div className="flex flex-col gap-md border-t border-outline pt-lg">
                <p className="text-body-sm text-text-secondary">
                  Choose a decision. Each one asks for the reason before it is applied.
                </p>
                <div className="flex flex-wrap gap-sm">
                  <ActionButton
                    url={`/api/admin/reports/${r.id}/action`}
                    label="Dismiss"
                    size="md"
                    body={{ action: 'DISMISS' }}
                    noteField="note"
                    noteLabel="Reason"
                    done="Report dismissed."
                  />
                  {r.targetType === 'MESSAGE' && (
                    <ActionButton
                      url={`/api/admin/reports/${r.id}/action`}
                      label="Hide message"
                      size="md"
                      body={{ action: 'HIDE_MESSAGE' }}
                      noteField="note"
                      noteLabel="Reason"
                      done="Message hidden."
                    />
                  )}
                  {r.targetType !== 'CANDIDATE' && (
                    <ActionButton
                      url={`/api/admin/reports/${r.id}/action`}
                      label="Warn company"
                      size="md"
                      body={{ action: 'WARN_COMPANY' }}
                      noteField="note"
                      noteLabel="Message to the company"
                      done="Warning sent."
                    />
                  )}
                  <ActionButton
                    url={`/api/admin/reports/${r.id}/action`}
                    label="Suspend user"
                    variant="danger"
                    size="md"
                    body={{ action: 'SUSPEND_USER' }}
                    noteField="note"
                    noteLabel="Reason"
                    done="User suspended."
                  />
                  {r.targetType !== 'CANDIDATE' && (
                    <ActionButton
                      url={`/api/admin/reports/${r.id}/action`}
                      label="Revoke company verification"
                      variant="danger"
                      size="md"
                      body={{ action: 'REVOKE_COMPANY' }}
                      noteField="note"
                      noteLabel="Reason"
                      done="Verification revoked."
                    />
                  )}
                </div>
              </div>
            ) : (
              <p className="border-t border-outline pt-lg text-body-md text-text-secondary">
                Closed. No further decision needed.
              </p>
            )}
            {nextOpen && (
              <Link
                href={`/admin/reports?id=${nextOpen.id}`}
                className="inline-flex min-h-[44px] items-center gap-xs self-end text-label-md font-semibold text-primary hover:text-secondary-navy"
              >
                Next open report
                <ChevronRight size={16} strokeWidth={2} aria-hidden />
              </Link>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
