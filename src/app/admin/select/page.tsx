import Link from 'next/link'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { sweepSelect } from '@/server/services/select'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { SELECT_STATUS } from '@/lib/select-status'
import { formatDate } from '@/lib/dates'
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
    <div>
      <PageHeader title="MIYO Select" kicker="Queue" />
      <Table label="Select requests">
        <thead>
          <tr>
            <Th>Company</Th>
            <Th>Role</Th>
            <Th>Status</Th>
            <Th>Due</Th>
            <Th>Assigned</Th>
            <Th num>Shortlist</Th>
            <Th>
              <span className="sr-only">Actions</span>
            </Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const [label, tone] = SELECT_STATUS[r.status] ?? SELECT_STATUS.SUBMITTED
            const soon =
              r.dueAt &&
              r.dueAt.getTime() - t.getTime() < 48 * 3600_000 &&
              ['SUBMITTED', 'IN_PROGRESS'].includes(r.status)
            return (
              <Tr key={r.id}>
                <Td>{r.company.displayName}</Td>
                <Td>
                  <Link href={`/admin/select/${r.id}`} className="font-medium text-navy-600 underline">
                    {r.role.title}
                  </Link>
                </Td>
                <Td>
                  <StatusChip tone={tone}>{label}</StatusChip>
                </Td>
                <Td className={soon ? 'font-semibold text-danger' : ''}>
                  {r.dueAt ? formatDate(r.dueAt) : '-'}
                </Td>
                <Td>{r.assignedAdminId ? admins[r.assignedAdminId] : 'Unassigned'}</Td>
                <Td num>{r.entries.length}</Td>
                <Td>
                  {!r.assignedAdminId && ['SUBMITTED', 'IN_PROGRESS'].includes(r.status) && (
                    <AssignButton id={r.id} />
                  )}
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
