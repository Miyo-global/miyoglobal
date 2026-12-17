import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { ActionButton } from '@/components/admin/ActionButton'
import { formatDate } from '@/lib/dates'

export const metadata = { title: 'Privacy requests' }

/** Export and erasure requests from verified people. Sample people are fictional and never appear here. */
export default async function Privacy() {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const rows = await db.dataRequest.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: { user: { select: { email: true, fullName: true, role: true } } },
  })
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Privacy requests">
        Erasure overwrites personal details, deletes stored files and removes the sign-in account. Invoices,
        receipts and audit entries stay, tied to an anonymous record. Answer each request within the period
        the privacy notice states.
      </PageHeader>
      <Table label="Privacy requests">
        <thead>
          <tr>
            <Th>Received</Th>
            <Th>Person</Th>
            <Th>Request</Th>
            <Th>Status</Th>
            <Th num>Actions</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <Tr key={r.id}>
              <Td className="whitespace-nowrap">{formatDate(r.createdAt)}</Td>
              <Td>
                <span className="block">{r.user.fullName}</span>
                <span className="font-mono text-mono-sm text-text-secondary">{r.user.email}</span>
              </Td>
              <Td>{r.kind === 'ERASURE' ? 'Erase my data' : 'Copy of my data'}</Td>
              <Td>
                <StatusChip tone={r.status === 'COMPLETED' ? 'success' : 'warning'}>
                  {r.status === 'COMPLETED' ? `Done ${formatDate(r.completedAt!)}` : 'Waiting'}
                </StatusChip>
              </Td>
              <Td num>
                {r.status !== 'COMPLETED' && (
                  <ActionButton
                    url={`/api/admin/privacy/${r.id}`}
                    label={r.kind === 'ERASURE' ? 'Erase now' : 'Mark sent'}
                    variant={r.kind === 'ERASURE' ? 'danger' : 'primary'}
                    confirmTitle={r.kind === 'ERASURE' ? 'Erase this person?' : 'Mark the copy as sent?'}
                    confirmText={
                      r.kind === 'ERASURE'
                        ? 'This cannot be undone. Personal details and files are removed now.'
                        : 'Send the exported file to the person from the privacy mailbox first.'
                    }
                    done="Recorded."
                  />
                )}
              </Td>
            </Tr>
          ))}
          {!rows.length && <TableEmpty cols={5}>No requests.</TableEmpty>}
        </tbody>
      </Table>
    </div>
  )
}
