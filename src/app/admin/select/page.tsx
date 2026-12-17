import Link from 'next/link'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { deskQueue } from '@/server/services/select'
import { selectReport } from '@/server/services/select-report'
import { EmptyState, PageHeader, Section } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { ChevronRight, CircleCheck } from '@/components/icons'
import { SELECT_STATUS } from '@/lib/select-status'
import { formatDate, formatDateTime, formatRemaining, zoneFor } from '@/lib/dates'
import { cn } from '@/lib/cn'
import { AssignButton } from './AssignButton'
import { SelectNumbers } from './SelectNumbers'

export const metadata = { title: 'Select' }

const TONE = { danger: 'text-danger', warning: 'text-on-warning-container', neutral: 'text-on-surface' }
const WORKING = ['SUBMITTED', 'IN_PROGRESS']

export default async function AdminSelect() {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  const u = await pageUser('ADMIN')
  const { rows, t } = await deskQueue()
  const admins = Object.fromEntries(
    (await db.user.findMany({ where: { role: 'ADMIN' } })).map((a) => [a.id, a.fullName]),
  )
  type Q = (typeof rows)[number]
  const finished = (q: Q) => ['CLOSED', 'CANCELLED'].includes(q.r.status)
  const working = (q: Q) => WORKING.includes(q.r.status)
  const open = rows.filter((q) => !finished(q))
  const done = rows.filter(finished)
  // Each open order sits in exactly one group, in the order the desk should look at them.
  const due = open.filter((q) => working(q) && q.r.assignedAdminId)
  const unclaimed = open.filter((q) => working(q) && !q.r.assignedAdminId)
  const blocked = open.filter((q) => q.r.status === 'AWAITING_PAYMENT')
  const delivered = open.filter((q) => q.r.status === 'SHORTLIST_READY')
  const soon = due.filter((q) => !q.overdue && q.r.dueAt && +q.r.dueAt - +t < 24 * 36e5)

  const row = (q: Q) => {
    const { r } = q
    const zone = zoneFor(r.company.country)
    const [name, tone] = SELECT_STATUS[r.status] ?? SELECT_STATUS.SUBMITTED
    const isWorking = working(q)
    const soonDue = isWorking && r.dueAt && (q.overdue || +r.dueAt - +t < 24 * 36e5)
    return (
      <li
        key={r.id}
        className="flex flex-col gap-md px-5 py-md sm:px-[26px] md:flex-row md:items-center md:justify-between md:gap-xl"
      >
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-sm gap-y-xs">
            <span className="font-heading text-title-md text-primary">{r.role.title}</span>
            <StatusChip tone={tone}>{name}</StatusChip>
          </p>
          <p className="text-body-sm text-text-secondary">
            {r.company.displayName} · {r.role.ref}
          </p>
          <p className={cn('mt-xs text-body-md font-semibold', TONE[q.next.tone])}>{q.next.text}</p>
          <p className="mt-xs flex flex-wrap items-center gap-x-md gap-y-xs text-body-sm text-text-secondary">
            {r.dueAt ? (
              soonDue ? (
                <StatusChip tone="warning">
                  {q.overdue
                    ? `Was due ${formatDate(r.dueAt, zone)}`
                    : `Due ${formatDate(r.dueAt, zone)}, ${formatRemaining(+r.dueAt - +t)} left`}
                </StatusChip>
              ) : (
                <span className="tabular text-on-surface">
                  Due {formatDate(r.dueAt, zone)}
                  {isWorking ? `, ${formatRemaining(+r.dueAt - +t)} left` : ''}
                </span>
              )
            ) : (
              <span>Not started</span>
            )}
            <span>Owner: {r.assignedAdminId ? (admins[r.assignedAdminId] ?? 'Desk') : 'Nobody yet'}</span>
            <span className="tabular">
              {q.cards} {q.cards === 1 ? 'person' : 'people'}
              {q.waiting > 0 ? `, ${q.waiting} not agreed yet` : ''}
            </span>
            <span>Last contact {r.lastContactAt ? formatDateTime(r.lastContactAt) : 'not logged'}</span>
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-sm">
          {isWorking && !r.assignedAdminId && <AssignButton id={r.id} primary />}
          <Link
            href={`/admin/select/${r.id}`}
            aria-label={`Open brief for ${r.role.title}`}
            className="inline-flex min-h-[44px] items-center gap-xs rounded-[10px] border border-outline-strong bg-surface-card px-[14px] text-label-md font-semibold text-primary hover:bg-surface"
          >
            Open
            <ChevronRight size={16} strokeWidth={2} aria-hidden />
          </Link>
        </div>
      </li>
    )
  }

  const group = (title: string, description: string, items: Q[], empty: string, testId: string) => (
    <Section title={`${title} (${items.length})`} description={description} testId={testId}>
      {items.length ? (
        <ul
          aria-label={title}
          className="divide-y divide-outline rounded-xl border border-outline bg-surface-card"
        >
          {items.map(row)}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-outline-strong bg-surface-card px-5 py-lg text-body-md text-text-secondary">
          {empty}
        </p>
      )}
    </Section>
  )

  return (
    <div className="flex flex-col gap-2xl">
      <PageHeader title="MIYO Select" kicker="Assignments">
        {open.filter((q) => q.overdue).length} overdue, {soon.length} due in the next 24 hours,{' '}
        {unclaimed.length} unclaimed, {open.reduce((n, q) => n + q.waiting, 0)} people still to agree.
      </PageHeader>

      {open.length === 0 ? (
        <EmptyState icon={CircleCheck}>
          No open Select orders. New briefs appear here once approved.
        </EmptyState>
      ) : (
        <>
          {group(
            'Due',
            'Claimed orders being searched, nearest deadline first.',
            due,
            'No claimed orders are running.',
            'select-due',
          )}
          {group(
            'Unclaimed',
            'Running orders nobody owns yet. Claim one before you start work on it.',
            unclaimed,
            'Every running order has an owner.',
            'select-unclaimed',
          )}
          {group(
            'Blocked',
            'Waiting on the company: brief approval or payment. The deadline starts once both are done.',
            blocked,
            'Nothing is waiting on a company.',
            'select-blocked',
          )}
          {group(
            'After delivery',
            'Shortlists the company has. Replacements, decisions and interview follow-ups.',
            delivered,
            'No delivered shortlists need follow-up.',
            'select-delivered',
          )}
        </>
      )}

      <Section
        title="How Select is doing"
        description={
          u.workspace === 'LIVE'
            ? 'Counted from verified orders and recorded bank receipts.'
            : 'Sample workspace. Payments are tests, not income.'
        }
      >
        <SelectNumbers report={await selectReport()} live={u.workspace === 'LIVE'} />
      </Section>

      <details className="group rounded-xl border border-outline bg-surface-card">
        <summary className="flex min-h-[56px] cursor-pointer items-center justify-between gap-md px-5 text-label-lg text-primary sm:px-[26px]">
          Finished orders ({done.length})
          <ChevronRight
            size={18}
            strokeWidth={2}
            aria-hidden
            className="transition-transform duration-fast group-open:rotate-90"
          />
        </summary>
        {done.length ? (
          <ul aria-label="Finished Select orders" className="divide-y divide-outline border-t border-outline">
            {done.map(row)}
          </ul>
        ) : (
          <p className="border-t border-outline px-5 py-lg text-body-md text-text-secondary sm:px-[26px]">
            No finished orders yet.
          </p>
        )}
      </details>
    </div>
  )
}
