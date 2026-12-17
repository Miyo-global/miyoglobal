import { pageUser } from '@/server/auth/session'
import { deskAllows } from '@/lib/desk-roles'
import { PilotLedger } from './PilotLedger'
import { db } from '@/server/db'
import { Banner, EmptyState, PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, FilterChip } from '@/components/ui/Table'
import { StatusChip, type Tone } from '@/components/ui/Chips'
import { LinkButton } from '@/components/ui/Button'
import { ActionButton } from '@/components/admin/ActionButton'
import { Receipt } from '@/components/icons'
import { formatDate } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import type { Currency } from '@/lib/types'

export const metadata = { title: 'Payments' }

const TONE: Record<string, Tone> = { SUCCEEDED: 'success', PENDING: 'warning', FAILED: 'danger' }
const STATUS: Record<string, string> = {
  PENDING: 'Awaiting confirmation',
  SUCCEEDED: 'Paid',
  FAILED: 'Failed',
  REFUNDED: 'Refunded',
}

/** What kind of record each sample payment is, so invoice, receipt and refund never blur together. */
function recordKind(status: string, invoice?: string) {
  if (status === 'REFUNDED') return ['Refund', invoice ? `of invoice ${invoice}` : 'no invoice']
  if (status === 'SUCCEEDED') return ['Invoice and receipt', invoice ?? 'Invoice not issued']
  if (status === 'PENDING') return ['Transfer to confirm', 'No invoice until marked paid']
  return ['Failed attempt', 'No invoice']
}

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
  const filtered = !!(sp.status || sp.currency || sp.purpose)
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Payments and bank transfers">
        Confirm sample bank transfers, issue refunds and check GST and VAT invoices for India and UAE.
      </PageHeader>
      <Banner tone="warning" title="Sample payments, not banking records">
        Every row here is a simulated checkout between fictional companies. No money moved, and none of it
        counts as revenue. Real pilot invoices and bank receipts live only in the verified workspace.
      </Banner>

      <div className="flex flex-col gap-md rounded-xl border border-outline bg-surface-card p-lg">
        <div className="flex flex-wrap items-center gap-sm" role="group" aria-label="Status">
          <span className="w-16 text-label-sm text-text-secondary">Status</span>
          <FilterChip href={q({ status: undefined })} active={!sp.status}>
            All
          </FilterChip>
          {['PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED'].map((s) => (
            <FilterChip key={s} href={q({ status: s })} active={sp.status === s}>
              {s[0] + s.slice(1).toLowerCase()}
            </FilterChip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-sm" role="group" aria-label="Currency">
          <span className="w-16 text-label-sm text-text-secondary">Currency</span>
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
          <span className="tabular ml-auto text-label-sm text-text-secondary">{rows.length} payments</span>
        </div>
      </div>

      {rows.length ? (
        <Table label="Payments">
          <thead>
            <tr>
              <Th>Employer</Th>
              <Th>Record</Th>
              <Th num>Amount incl. tax</Th>
              <Th>Status</Th>
              <Th num>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const [kind, ref] = recordKind(p.status, p.invoice?.number)
              return (
                <Tr key={p.id}>
                  <Td className="min-w-[200px]">
                    <span className="block font-semibold text-on-surface">{p.company.displayName}</span>
                    <span className="text-text-secondary">
                      {formatDate(p.createdAt)} · {p.purpose.toLowerCase().replace('_', ' ')}
                    </span>
                  </Td>
                  <Td className="min-w-[170px]">
                    <span className="block font-semibold text-on-surface">{kind}</span>
                    <span className="tabular block whitespace-nowrap text-text-secondary">{ref}</span>
                    <span className="block text-label-sm text-text-secondary">
                      {p.method === 'CARD'
                        ? `Card ·${p.methodLast4OrHandle}`
                        : p.method === 'UPI'
                          ? `UPI ${p.methodLast4OrHandle}`
                          : `Bank transfer ${p.methodLast4OrHandle}`}
                    </span>
                  </Td>
                  <Td num className="whitespace-nowrap">
                    <span className="block">{formatMoney(p.totalMinor, p.currency as Currency)}</span>
                    <span className="text-label-sm text-text-secondary">{p.currency}</span>
                  </Td>
                  <Td className="min-w-[150px]">
                    <StatusChip tone={TONE[p.status] ?? 'neutral'}>{STATUS[p.status] ?? p.status}</StatusChip>
                    {p.refundNote && (
                      <span className="mt-xs block max-w-[220px] text-text-secondary">{p.refundNote}</span>
                    )}
                  </Td>
                  <Td num className="whitespace-nowrap">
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
                        confirmText="Records a sample refund against this invoice. No money moves."
                        done="Payment refunded."
                      />
                    )}
                  </Td>
                </Tr>
              )
            })}
          </tbody>
        </Table>
      ) : (
        <EmptyState
          icon={Receipt}
          action={
            filtered ? (
              <LinkButton href="/admin/payments" variant="secondary">
                Clear filters
              </LinkButton>
            ) : undefined
          }
        >
          {filtered ? 'No payments match these filters.' : 'No sample payments yet.'}
        </EmptyState>
      )}
    </div>
  )
}
