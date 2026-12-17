import { pageUser } from '@/server/auth/session'
import Link from 'next/link'
import { db } from '@/server/db'
import { deskQueue } from '@/server/services/select'
import { selectReport } from '@/server/services/select-report'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { SELECT_STATUS } from '@/lib/select-status'
import { formatDate, formatDateTime, formatRemaining, zoneFor } from '@/lib/dates'
import { cn } from '@/lib/cn'
import { AssignButton } from './AssignButton'
import { SelectNumbers } from './SelectNumbers'

export const metadata = { title: 'Select' }

const TONE = { danger: 'text-danger font-semibold', warning: 'text-warning font-semibold', neutral: '' }

export default async function AdminSelect() {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const { rows, t } = await deskQueue()
  const admins = Object.fromEntries(
    (await db.user.findMany({ where: { role: 'ADMIN' } })).map((a) => [a.id, a.fullName]),
  )
  const open = rows.filter((q) => !['CLOSED', 'CANCELLED'].includes(q.r.status))
  const done = rows.filter((q) => ['CLOSED', 'CANCELLED'].includes(q.r.status))
  const soon = open.filter(
    (q) => ['SUBMITTED', 'IN_PROGRESS'].includes(q.r.status) && q.r.dueAt && +q.r.dueAt - +t < 24 * 36e5,
  )
  const table = (items: typeof rows, label: string) => (
    <Table label={label}>
      <thead>
        <tr>
          <Th>Company and role</Th>
          <Th>Due</Th>
          <Th>Next</Th>
          <Th>People</Th>
          <Th>Owner</Th>
          <Th>Last contact</Th>
          <Th num>Open</Th>
        </tr>
      </thead>
      <tbody>
        {items.map((q) => {
          const { r } = q
          const zone = zoneFor(r.company.country)
          const [name, tone] = SELECT_STATUS[r.status] ?? SELECT_STATUS.SUBMITTED
          const working = ['SUBMITTED', 'IN_PROGRESS'].includes(r.status)
          return (
            <Tr key={r.id}>
              <Td>
                <span className="block font-semibold text-on-surface">{r.role.title}</span>
                <span className="block text-body-sm text-text-secondary">{r.company.displayName}</span>
                <span className="mt-xs inline-block">
                  <StatusChip tone={tone}>{name}</StatusChip>
                </span>
              </Td>
              <Td>
                {r.dueAt ? formatDate(r.dueAt, zone) : 'Not started'}
                {working && r.dueAt && (
                  <span className={cn('block text-body-sm', q.overdue ? TONE.danger : 'text-text-secondary')}>
                    {q.overdue ? 'Overdue' : `${formatRemaining(+r.dueAt - +t)} left`}
                  </span>
                )}
              </Td>
              <Td>
                <span className={TONE[q.next.tone]}>{q.next.text}</span>
              </Td>
              <Td>
                {q.cards}
                {q.waiting > 0 && (
                  <span className="block text-body-sm text-text-secondary">{q.waiting} not agreed yet</span>
                )}
              </Td>
              <Td>
                {r.assignedAdminId ? (
                  admins[r.assignedAdminId]
                ) : working ? (
                  <AssignButton id={r.id} />
                ) : (
                  'Nobody'
                )}
              </Td>
              <Td>{r.lastContactAt ? formatDateTime(r.lastContactAt) : 'None logged'}</Td>
              <Td num>
                <Link
                  href={`/admin/select/${r.id}`}
                  aria-label={`Open brief for ${r.role.title}`}
                  className="inline-flex min-h-[40px] items-center rounded border border-field bg-surface-card px-md text-label-md text-primary hover:bg-surface"
                >
                  Open
                </Link>
              </Td>
            </Tr>
          )
        })}
        {!items.length && <TableEmpty cols={7}>Nothing here.</TableEmpty>}
      </tbody>
    </Table>
  )
  return (
    <div className="flex flex-col gap-2xl">
      <PageHeader title="MIYO Select">
        {open.filter((q) => q.overdue).length} overdue, {soon.filter((q) => !q.overdue).length} due in the
        next 24 hours, {open.reduce((n, q) => n + q.waiting, 0)} people still to agree.
      </PageHeader>
      {table(open, 'Open Select orders')}
      <section aria-labelledby="numbers">
        <h2 id="numbers" className="mb-md font-title text-title-lg text-primary">
          How Select is doing
        </h2>
        <SelectNumbers report={await selectReport()} />
      </section>
      <section aria-labelledby="done">
        <h2 id="done" className="mb-md font-title text-title-lg text-primary">
          Finished orders
        </h2>
        {table(done, 'Finished Select orders')}
      </section>
    </div>
  )
}
