import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import Link from 'next/link'
import { cn } from '@/lib/cn'
import { formatDateTime } from '@/lib/dates'

export const metadata = { title: 'Webhooks' }

export default async function Webhooks({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const sp = await searchParams
  const rows = await db.outboundWebhook.findMany({
    include: { match: { include: { role: true, candidate: true } } },
    orderBy: { createdAt: 'desc' },
  })
  const sel = rows.find((w) => w.id === sp.id) ?? rows[0]
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="ATS webhooks">
        Inspect outbound webhook deliveries for hires, with signature headers and JSON payloads (demo
        environment).
      </PageHeader>
      <div className="grid items-start gap-xl lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <Table label="Webhooks">
          <thead>
            <tr>
              <Th>Match</Th>
              <Th>Ref</Th>
              <Th>Status</Th>
              <Th>Timestamp</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((w) => (
              <Tr key={w.id} testId="webhook-row">
                <Td>
                  <Link
                    href={`/admin/webhooks?id=${w.id}`}
                    aria-current={sel?.id === w.id ? 'true' : undefined}
                    className={cn(
                      'font-semibold text-primary',
                      sel?.id === w.id ? 'underline' : 'hover:underline',
                    )}
                    data-signature={w.signature}
                  >
                    {w.match.candidate.firstName} {w.match.candidate.lastName}
                  </Link>
                </Td>
                <Td className="font-mono text-mono-sm">{w.match.role.ref}</Td>
                <Td>
                  <span
                    className={cn(
                      'rounded-sm px-sm py-[2px] font-mono text-mono-sm',
                      w.status === 'FAILED'
                        ? 'bg-danger-container text-on-danger-container'
                        : 'bg-success-container text-on-success-container',
                    )}
                  >
                    {w.status}
                  </span>
                </Td>
                <Td className="font-mono text-mono-sm">{formatDateTime(new Date(w.timestamp * 1000))}</Td>
              </Tr>
            ))}
            {!rows.length && <TableEmpty cols={4}>No hires sent to the ATS yet.</TableEmpty>}
          </tbody>
        </Table>
        {sel && (
          <section className="flex flex-col gap-md rounded-md border border-outline bg-surface-card p-xl">
            <h2 className="font-headline text-title-lg text-primary">
              Payload viewer · {sel.match.role.ref}
            </h2>
            <div>
              <p className="text-label-md text-text-secondary">HMAC signature</p>
              <p className="mt-xs truncate rounded bg-surface-container px-md py-sm font-mono text-mono-sm">
                X-MIYO-Signature: sha256={sel.signature}
              </p>
            </div>
            <div>
              <p className="text-label-md text-text-secondary">JSON payload</p>
              <pre className="mt-xs overflow-auto whitespace-pre-wrap rounded bg-deep-navy p-md font-mono text-mono-sm text-on-primary">
                {JSON.stringify(json(sel.payload, {}), null, 2)}
              </pre>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
