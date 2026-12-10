import Link from 'next/link'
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
    <div>
      <PageHeader title="Payments" />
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
            <Th>Date</Th>
            <Th>Company</Th>
            <Th>Purpose</Th>
            <Th num>Total</Th>
            <Th>Method</Th>
            <Th>Status</Th>
            <Th>Invoice</Th>
            <Th>
              <span className="sr-only">Actions</span>
            </Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <Tr key={p.id}>
              <Td>{formatDate(p.createdAt)}</Td>
              <Td>{p.company.displayName}</Td>
              <Td>{p.purpose.toLowerCase().replace('_', ' ')}</Td>
              <Td num>{formatMoney(p.totalMinor, p.currency as Currency)}</Td>
              <Td className="font-mono text-[13px]">
                {p.method === 'CARD'
                  ? `card ·${p.methodLast4OrHandle}`
                  : p.method === 'UPI'
                    ? p.methodLast4OrHandle
                    : `bank ${p.methodLast4OrHandle}`}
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
                  {p.status.toLowerCase()}
                </StatusChip>
              </Td>
              <Td className="font-mono text-[13px]">{p.invoice?.number ?? ''}</Td>
              <Td>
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
                    label="Refund"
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
            <TableEmpty cols={8}>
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
