import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { PageHeader, Card, EmptyState } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { ActionButton } from '@/components/admin/ActionButton'
import { Flag } from '@/components/icons'
import Link from 'next/link'
import { now } from '@/server/clock'
import { formatDateTime, relativeAge } from '@/lib/dates'
import { cn } from '@/lib/cn'

export const metadata = { title: 'Reports' }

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
  const reason = (x: (typeof rows)[number]) => x.reason.toLowerCase().replace('_', ' ')
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Moderation and report queue">
        Investigate salary misrepresentation, off-platform requests and inappropriate chat messages.{' '}
        <span className="font-mono">{open}</span> open.
      </PageHeader>
      {!r ? (
        <Card>
          <EmptyState icon={Flag}>No reports.</EmptyState>
        </Card>
      ) : (
        <div className="grid items-start gap-xl lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <nav
            aria-label="Reports"
            className="overflow-hidden rounded-md border border-outline bg-surface-card"
          >
            <div className="border-b border-outline bg-surface-container px-lg py-md text-label-md text-text-secondary">
              Reports (<span className="font-mono">{rows.length}</span>)
            </div>
            <ul className="divide-y divide-outline">
              {rows.map((x, i) => (
                <li key={x.id}>
                  <Link
                    href={`/admin/reports?id=${x.id}`}
                    aria-current={i === idx ? 'true' : undefined}
                    className={cn(
                      'flex flex-col gap-xs px-lg py-lg hover:bg-surface',
                      i === idx && 'border-l-4 border-primary bg-info-container/40',
                    )}
                  >
                    <span className="flex items-start justify-between gap-md">
                      <span className="text-label-lg font-semibold capitalize text-primary">
                        REP-{x.id.slice(-4).toUpperCase()} · {reason(x)}
                      </span>
                      <span
                        className={cn(
                          'shrink-0 font-mono text-mono-sm',
                          x.status === 'OPEN' ? 'text-danger' : 'text-text-secondary',
                        )}
                      >
                        {x.status === 'OPEN' ? relativeAge(t.getTime() - x.createdAt.getTime()) : 'closed'}
                      </span>
                    </span>
                    <span className="truncate text-body-sm text-text-secondary">
                      Reported: {detail[i]} · by {users[x.reporterUserId]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <section className="flex flex-col gap-lg rounded-md border border-outline bg-surface-card p-xl">
            <header className="flex items-start justify-between gap-md border-b border-outline pb-lg">
              <div>
                <h2 className="font-headline text-headline-md text-primary">
                  Report #REP-{r.id.slice(-4).toUpperCase()}
                </h2>
                <p className="mt-xs text-body-sm text-text-secondary">
                  <span className="capitalize">{reason(r)}</span> · {r.targetType.toLowerCase()} reported by{' '}
                  {users[r.reporterUserId]} · {formatDateTime(r.createdAt)}
                </p>
              </div>
              <StatusChip tone={r.status === 'OPEN' ? 'warning' : 'neutral'}>
                {r.status.toLowerCase()}
              </StatusChip>
            </header>
            <div className="rounded border border-outline bg-surface p-lg text-body-sm text-on-surface">
              <p className="text-label-md text-text-secondary">Evidence</p>
              <p className="mt-xs font-semibold">{detail[idx]}</p>
              {r.details && <p className="mt-xs">&ldquo;{r.details}&rdquo;</p>}
              {r.actionNote && <p className="mt-xs text-text-secondary">Desk note: {r.actionNote}</p>}
            </div>
            {r.status === 'OPEN' && (
              <div className="flex flex-wrap justify-end gap-md border-t border-outline pt-lg">
                <ActionButton
                  url={`/api/admin/reports/${r.id}/action`}
                  label="Dismiss"
                  body={{ action: 'DISMISS' }}
                  noteField="note"
                  done="Report dismissed."
                />
                {r.targetType === 'MESSAGE' && (
                  <ActionButton
                    url={`/api/admin/reports/${r.id}/action`}
                    label="Hide message"
                    body={{ action: 'HIDE_MESSAGE' }}
                    noteField="note"
                    done="Message hidden."
                  />
                )}
                {r.targetType !== 'CANDIDATE' && (
                  <ActionButton
                    url={`/api/admin/reports/${r.id}/action`}
                    label="Warn company"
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
                  body={{ action: 'SUSPEND_USER' }}
                  noteField="note"
                  done="User suspended."
                />
                {r.targetType !== 'CANDIDATE' && (
                  <ActionButton
                    url={`/api/admin/reports/${r.id}/action`}
                    label="Revoke company verification"
                    variant="danger"
                    body={{ action: 'REVOKE_COMPANY' }}
                    noteField="note"
                    done="Verification revoked."
                  />
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
