import { db, json } from '@/server/db'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { formatDateTime } from '@/lib/dates'

export const metadata = { title: 'Webhooks' }

export default async function Webhooks() {
  const rows = await db.outboundWebhook.findMany({
    include: { match: { include: { role: true, candidate: true } } },
    orderBy: { createdAt: 'desc' },
  })
  return (
    <div>
      <PageHeader title="ATS webhooks" kicker="Outbound log" />
      <Table label="Webhooks">
        <thead>
          <tr>
            <Th>Match</Th>
            <Th>Ref</Th>
            <Th>Status</Th>
            <Th>Time</Th>
            <Th>Signature</Th>
            <Th>Payload</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((w) => (
            <Tr key={w.id} testId="webhook-row">
              <Td>
                {w.match.candidate.firstName} {w.match.candidate.lastName}
              </Td>
              <Td className="font-mono">{w.match.role.ref}</Td>
              <Td>
                <StatusChip tone={w.status === 'FAILED' ? 'danger' : 'success'}>{w.status}</StatusChip>
              </Td>
              <Td className="font-mono">{formatDateTime(new Date(w.timestamp * 1000))}</Td>
              <Td className="font-mono text-[12px]">
                <span title={w.signature} data-signature={w.signature}>
                  {w.signature.slice(0, 16)}…
                </span>
              </Td>
              <Td>
                <details>
                  <summary className="cursor-pointer text-primary underline">View payload</summary>
                  <pre className="mt-2 max-w-md overflow-auto whitespace-pre-wrap rounded bg-surface-container p-2 font-mono text-[12px]">
                    {JSON.stringify(json(w.payload, {}), null, 2)}
                  </pre>
                </details>
              </Td>
            </Tr>
          ))}
          {!rows.length && <TableEmpty cols={6}>No hires sent to the ATS yet.</TableEmpty>}
        </tbody>
      </Table>
    </div>
  )
}
