import Link from 'next/link'
import { pageUser } from '@/server/auth/session'
import { deskAllows } from '@/lib/desk-roles'
import { PilotLedger } from './PilotLedger'
import { db } from '@/server/db'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty, Toolbar, FilterChip } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { ActionButton } from '@/components/admin/ActionButton'
import { formatDate } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import type { Currency } from '@/lib/types'

export const metadata = { title: 'Payments' }

export default async function Payments({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; currency?: string; purpose?: string }>
}) {
  const sp = await searchParams
  const u = await pageUser('ADMIN')
  if (u.workspace === 'LIVE') return <PilotLedger canWrite={deskAllows(u.staffRole, 'payments', true)} />
  const rows = await db.payment.findMany({
    where: {
      ...(sp.status ? { status: sp.status } : {}),
      ...(sp.currency ? { currency: sp.currency } : {}),
      ...(sp.purpose ? { purpose: sp.purpose } : {}),
    },
    include: { company: true, invoice: true },
    orderBy: { createdAt: 'desc' },
  })
  const q = (o: Record<string, string | undefined>) =>
    `/admin/payments?${new URLSearchParams(Object.entries({ ...sp, ...o }).filter(([, v]) => v) as [string, string][])}`
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Payments and bank transfers">
        Confirm India and UAE bank transfers, issue refunds and check GST and VAT invoices.
      </PageHeader>
      <Toolbar count={`${rows.length} payments`}>
        <FilterChip href={q({ status: undefined })} active={!sp.status}>
          All
        </FilterChip>
        {['PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED'].map((s) => (
          <FilterChip key={s} href={q({ status: s })} active={sp.status === s}>
            {s[0] + s.slice(1).toLowerCase()}
          </FilterChip>
        ))}
        <FilterChip
          href={q({ currency: sp.currency === 'INR' ? undefined : 'INR' })}
          active={sp.currency === 'INR'}
        >
          INR
        </FilterChip>
        <FilterChip
          href={q({ currency: sp.currency === 'AED' ? undefined : 'AED' })}
          active={sp.currency === 'AED'}
        >
          AED
        </FilterChip>
      </Toolbar>
      <Table label="Payments">
        <thead>
          <tr>
            <Th>Invoice</Th>
            <Th>Employer</Th>
            <Th>Method</Th>
            <Th num>Amount (incl. tax)</Th>
            <Th>Status</Th>
            <Th num>Actions</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <Tr key={p.id}>
              <Td className="font-mono text-mono-sm text-text-secondary">{p.invoice?.number ?? '-'}</Td>
              <Td>
                <span className="block font-semibold text-on-surface">{p.company.displayName}</span>
                <span className="text-body-sm text-text-secondary">
                  {formatDate(p.createdAt)} · {p.purpose.toLowerCase().replace('_', ' ')}
                </span>
              </Td>
              <Td>
                <span className="block">
                  {p.method === 'CARD' ? 'Card' : p.method === 'UPI' ? 'UPI' : 'Bank transfer'}
                </span>
                <span className="font-mono text-mono-sm text-text-secondary">
                  {p.method === 'CARD' ? `·${p.methodLast4OrHandle}` : p.methodLast4OrHandle}
                </span>
              </Td>
              <Td num>
                <span className="font-mono">{formatMoney(p.totalMinor, p.currency as Currency)}</span>
              </Td>
              <Td>
                <StatusChip
                  tone={
                    p.status === 'SUCCEEDED'
                      ? 'success'
                      : p.status === 'PENDING'
                        ? 'warning'
                        : p.status === 'FAILED'
                          ? 'danger'
                          : 'neutral'
                  }
                >
                  {p.status === 'PENDING'
                    ? 'Awaiting confirmation'
                    : p.status[0] + p.status.slice(1).toLowerCase()}
                </StatusChip>
              </Td>
              <Td num>
                {p.status === 'PENDING' && (
                  <ActionButton
                    url={`/api/admin/payments/${p.id}/mark-paid`}
                    label="Mark as paid"
                    variant="primary"
                    confirmTitle="Mark this transfer as paid?"
                    confirmText="This activates the purchase and issues the invoice."
                    done="Marked as paid. Invoice issued."
                  />
                )}
                {p.status === 'SUCCEEDED' && (
                  <ActionButton
                    url={`/api/admin/payments/${p.id}/refund`}
                    label="Issue refund"
                    variant="danger"
                    noteField="note"
                    noteLabel="Reason (required)"
                    done="Payment refunded."
                  />
                )}
              </Td>
            </Tr>
          ))}
          {!rows.length && (
            <TableEmpty cols={6}>
              No payments match these filters.{' '}
              <Link href="/admin/payments" className="underline">
                Clear filters
              </Link>
            </TableEmpty>
          )}
        </tbody>
      </Table>
    </div>
  )
}
