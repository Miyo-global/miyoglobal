import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { ActionButton } from '@/components/admin/ActionButton'
import { formatDateTime } from '@/lib/dates'

export const metadata = { title: 'Emails' }

const TONE: Record<string, 'success' | 'warning' | 'danger' | 'neutral'> = {
  SENT: 'success',
  QUEUED: 'warning',
  SENDING: 'warning',
  FAILED: 'danger',
}

/** Delivery status of every transactional email. Sample people never get email, so the sample desk sees none. */
export default async function Emails() {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const rows = await db.emailDelivery.findMany({ orderBy: { createdAt: 'desc' }, take: 200 })
  const failed = rows.filter((r) => r.status === 'FAILED').length
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Emails">
        Every email MIYO sent to a verified person, with its delivery status. {failed} failed in this list.
        Content is not stored here, only who, what and whether it was accepted.
      </PageHeader>
      <div>
        <ActionButton url="/api/admin/emails" label="Send everything waiting" done="Sending attempted." />
      </div>
      <Table label="Emails">
        <thead>
          <tr>
            <Th>When</Th>
            <Th>To</Th>
            <Th>Template</Th>
            <Th>Status</Th>
            <Th num>Actions</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <Tr key={r.id}>
              <Td className="whitespace-nowrap">{formatDateTime(r.createdAt)}</Td>
              <Td className="font-mono text-mono-sm">{r.to}</Td>
              <Td>
                <span className="block">{r.template}</span>
                <span className="text-body-sm text-text-secondary">{r.subject}</span>
              </Td>
              <Td>
                <StatusChip tone={TONE[r.status] ?? 'neutral'}>
                  {r.status[0] + r.status.slice(1).toLowerCase()} · {r.attempts} tries
                </StatusChip>
                {r.lastError && <span className="block text-body-sm text-danger">{r.lastError}</span>}
              </Td>
              <Td num>
                {r.status === 'FAILED' && (
                  <ActionButton url="/api/admin/emails" label="Retry" body={{ id: r.id }} done="Retried." />
                )}
              </Td>
            </Tr>
          ))}
          {!rows.length && <TableEmpty cols={5}>No emails yet.</TableEmpty>}
        </tbody>
      </Table>
    </div>
  )
}
