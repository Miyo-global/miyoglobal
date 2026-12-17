import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { payRangeFor } from '@/server/services/matching'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { RoleStatus } from '@/components/recruiter/RoleStatus'
import { ActionButton } from '@/components/admin/ActionButton'

export const metadata = { title: 'Roles' }

export default async function AdminRoles() {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const rows = await db.role.findMany({ include: { company: true }, orderBy: { ref: 'asc' } })
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Marketplace roles">
        Monitor pay band transparency, pause listings that break the rules, or close stale roles.{' '}
        <span className="font-mono">{rows.length}</span> roles.
      </PageHeader>
      <Table label="Roles">
        <thead>
          <tr>
            <Th>Role ID</Th>
            <Th>Title &amp; employer</Th>
            <Th>Pay band</Th>
            <Th>Status</Th>
            <Th num>Action</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <Tr key={r.id}>
              <Td className="font-mono text-mono-sm text-text-secondary">{r.ref}</Td>
              <Td>
                <span className="block font-semibold text-on-surface">{r.title}</span>
                <span className="block text-body-sm text-text-secondary">
                  {r.company.displayName} · {r.city}
                </span>
                {r.adminPauseReason && (
                  <span className="block text-body-sm text-danger">Paused by desk: {r.adminPauseReason}</span>
                )}
              </Td>
              <Td className="whitespace-nowrap font-mono">{payRangeFor(r)}</Td>
              <Td>
                <RoleStatus status={r.status} />
              </Td>
              <Td num>
                {r.status === 'OPEN' && (
                  <ActionButton
                    url={`/api/admin/roles/${r.id}/pause`}
                    label="Pause role"
                    variant="danger"
                    noteField="reason"
                    noteLabel="Reason (the company sees this)"
                    done="Role paused."
                  />
                )}
              </Td>
            </Tr>
          ))}
          {!rows.length && <TableEmpty cols={5}>No roles yet.</TableEmpty>}
        </tbody>
      </Table>
    </div>
  )
}
