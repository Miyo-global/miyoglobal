import { db } from '@/server/db'
import { payRangeFor } from '@/server/services/matching'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty, Toolbar } from '@/components/ui/Table'
import { RoleStatus } from '@/components/recruiter/RoleStatus'
import { ActionButton } from '@/components/admin/ActionButton'

export const metadata = { title: 'Roles' }

export default async function AdminRoles() {
  const rows = await db.role.findMany({ include: { company: true }, orderBy: { ref: 'asc' } })
  return (
    <div>
      <PageHeader title="Roles" />
      <Toolbar count={`${rows.length} roles`} />
      <Table label="Roles">
        <thead>
          <tr>
            <Th>Ref</Th>
            <Th>Role</Th>
            <Th>Company</Th>
            <Th>Status</Th>
            <Th>Pay band</Th>
            <Th>
              <span className="sr-only">Actions</span>
            </Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <Tr key={r.id}>
              <Td className="font-mono">{r.ref}</Td>
              <Td>
                {r.title}
                {r.adminPauseReason && (
                  <span className="block text-body-sm text-danger">Paused by desk: {r.adminPauseReason}</span>
                )}
              </Td>
              <Td>{r.company.displayName}</Td>
              <Td>
                <RoleStatus status={r.status} />
              </Td>
              <Td className="whitespace-nowrap font-mono">{payRangeFor(r)}</Td>
              <Td>
                {r.status === 'OPEN' && (
                  <ActionButton
                    url={`/api/admin/roles/${r.id}/pause`}
                    label="Pause"
                    variant="danger"
                    noteField="reason"
                    noteLabel="Reason (the company sees this)"
                    done="Role paused."
                  />
                )}
              </Td>
            </Tr>
          ))}
          {!rows.length && <TableEmpty cols={6}>No roles yet.</TableEmpty>}
        </tbody>
      </Table>
    </div>
  )
}
