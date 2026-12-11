import Link from 'next/link'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { sweepSelect } from '@/server/services/select'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { SELECT_STATUS } from '@/lib/select-status'
import { formatDate, formatRemaining } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import type { Currency } from '@/lib/types'
import { cn } from '@/lib/cn'
import { AssignButton } from './AssignButton'

export const metadata = { title: 'Select' }

export default async function AdminSelect() {
  await sweepSelect()
  const t = await now()
  const rows = await db.selectRequest.findMany({
    where: { status: { notIn: ['AWAITING_PAYMENT'] } },
    include: { role: true, company: true, entries: true },
    orderBy: [{ status: 'asc' }, { dueAt: 'asc' }],
  })
  const admins = Object.fromEntries(
    (await db.user.findMany({ where: { role: 'ADMIN' } })).map((a) => [a.id, a.fullName]),
  )
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="MIYO Select operations queue">
        Curate ranked 3 to 5 candidate shortlists with confirmed mutual interest before publishing to paying
        employers.
      </PageHeader>
      <Table label="Select requests">
        <thead>
          <tr>
            <Th>Request ID</Th>
            <Th>Employer &amp; role</Th>
            <Th>Fee paid</Th>
            <Th>Shortlist progress</Th>
            <Th>SLA remaining</Th>
            <Th>Assigned</Th>
            <Th num>Workspace</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const [label, tone] = SELECT_STATUS[r.status] ?? SELECT_STATUS.SUBMITTED
            const active = ['SUBMITTED', 'IN_PROGRESS'].includes(r.status)
            const left = r.dueAt ? r.dueAt.getTime() - t.getTime() : null
            const soon = active && left !== null && left < 48 * 3600_000
            return (
              <Tr key={r.id}>
                <Td>
                  <span className="font-mono text-mono-sm text-text-secondary">
                    SEL-{r.id.slice(-6).toUpperCase()}
                  </span>
                </Td>
                <Td>
                  <span className="block font-semibold text-on-surface">
                    {r.company.displayName} · {r.role.title}
                  </span>
                  <span className="text-body-sm text-text-secondary">
                    {r.dueAt ? `Due ${formatDate(r.dueAt)}` : 'No due date'}
                  </span>
                </Td>
                <Td>
                  <span className="font-mono text-mono-md">
                    {formatMoney(r.feeMinor, r.feeCurrency as Currency)}
                  </span>
                </Td>
                <Td>
                  <span className="flex flex-col items-start gap-xs">
                    <StatusChip tone={tone}>{label}</StatusChip>
                    <span className="text-label-sm text-text-secondary">
                      {r.entries.length} {r.entries.length === 1 ? 'candidate' : 'candidates'} added
                    </span>
                  </span>
                </Td>
                <Td>
                  <span
                    className={cn(
                      'font-mono text-mono-md',
                      soon ? 'text-warning' : active ? 'text-on-surface' : 'text-text-secondary',
                    )}
                  >
                    {active && left !== null ? formatRemaining(left) : '-'}
                  </span>
                </Td>
                <Td>
                  {r.assignedAdminId ? (
                    admins[r.assignedAdminId]
                  ) : active ? (
                    <AssignButton id={r.id} />
                  ) : (
                    'Unassigned'
                  )}
                </Td>
                <Td num>
                  <Link
                    href={`/admin/select/${r.id}`}
                    aria-label={`Open brief for ${r.role.title}`}
                    className={
                      active
                        ? 'inline-flex min-h-[32px] items-center rounded bg-primary px-md text-label-md font-semibold text-on-primary hover:bg-secondary-navy'
                        : 'inline-flex min-h-[32px] items-center rounded border border-outline bg-surface-card px-md text-label-md font-semibold text-primary hover:bg-surface'
                    }
                  >
                    Open brief
                  </Link>
                </Td>
              </Tr>
            )
          })}
          {!rows.length && <TableEmpty cols={7}>No Select requests yet.</TableEmpty>}
        </tbody>
      </Table>
    </div>
  )
}
