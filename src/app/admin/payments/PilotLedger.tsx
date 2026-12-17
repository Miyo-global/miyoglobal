import { pilotLedger } from '@/server/services/pilot-payments'
import { Banner, PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { ActionButton } from '@/components/admin/ActionButton'
import { formatDate } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { json } from '@/server/db'
import type { SelectTerms } from '@/lib/select-terms'
import type { Currency } from '@/lib/types'

const money = (m: number, c: string) => <span className="font-mono">{formatMoney(m, c as Currency)}</span>

/** Verified workspace: invoices issued by hand, bank receipts, reversals and refunds. Nothing here moves money. */
export async function PilotLedger({ canWrite }: { canWrite: boolean }) {
  const { invoices, receipts, unpaid, seller, open } = await pilotLedger()
  const today = new Date().toISOString().slice(0, 10)
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Pilot payments">
        Invoices the desk issues, bank transfers it reconciles and refunds it sends. Card checkout is off for
        verified companies. Recording here never charges or pays anyone.
      </PageHeader>
      {!open && (
        <Banner tone="info" title="Pilot payments are switched off">
          Set PILOT_OPERATIONS_ENABLED to record real invoices and receipts. Until then this page only reads.
        </Banner>
      )}
      {!seller.approved && (
        <Banner tone="warning" title="Seller and bank details are not confirmed">
          Invoices cannot be issued until seller_legal_name, seller_address, seller_tax_id and
          seller_bank_details are set in Settings and seller_details_approved is true. Tax treatment needs
          review by the business before the first invoice.
        </Banner>
      )}

      <section aria-labelledby="unpaid" className="flex flex-col gap-md">
        <h2 id="unpaid" className="font-title text-title-lg text-primary">
          Approved orders waiting for payment
        </h2>
        <Table label="Approved orders waiting for payment">
          <thead>
            <tr>
              <Th>Order</Th>
              <Th num>Total</Th>
              <Th>Invoice</Th>
              <Th num>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {unpaid.map((r) => {
              const terms = json<SelectTerms | null>(r.terms, null)
              const inv = r.invoices[0]
              return (
                <Tr key={r.id}>
                  <Td>
                    <span className="block font-semibold">{r.company.displayName}</span>
                    <span className="text-body-sm text-text-secondary">
                      {r.role.title} · approved {formatDate(r.approvedAt!)}
                    </span>
                  </Td>
                  <Td num>{terms ? money(terms.totalMinor, terms.currency) : '-'}</Td>
                  <Td className="font-mono text-mono-sm">{inv?.number ?? 'Not issued'}</Td>
                  <Td num>
                    {canWrite && open && !inv && (
                      <ActionButton
                        url={`/api/admin/select/${r.id}/payment-request`}
                        label="Issue invoice"
                        variant="primary"
                        confirmTitle="Issue an invoice for these approved terms?"
                        confirmText="The company is told to pay by bank transfer quoting the invoice number. Send the PDF yourself from the finance mailbox."
                        done="Invoice recorded."
                      />
                    )}
                    {canWrite && open && inv && terms && (
                      <ActionButton
                        url={`/api/admin/select/${r.id}/external-payment`}
                        label="Record bank receipt"
                        variant="primary"
                        confirmTitle={`Record payment for ${inv.number}?`}
                        confirmText="Check the bank statement first. The seven days start from the later of approval and the date received."
                        extra={[
                          { name: 'reference', label: 'Bank transaction reference', type: 'text' },
                          { name: 'payerName', label: 'Paid by (name on the transfer)', type: 'text' },
                          {
                            name: 'receivedOn',
                            label: 'Date received (YYYY-MM-DD)',
                            type: 'text',
                            initial: today,
                          },
                          {
                            name: 'amountMinor',
                            label: `Amount in minor units (${terms.currency === 'INR' ? 'paise' : 'fils'})`,
                            type: 'number',
                            initial: String(terms.totalMinor),
                          },
                          {
                            name: 'currency',
                            label: 'Currency',
                            type: 'select',
                            options: [{ value: terms.currency, label: terms.currency }],
                          },
                        ]}
                        done="Payment recorded. The search has started."
                      />
                    )}
                  </Td>
                </Tr>
              )
            })}
            {!unpaid.length && <TableEmpty cols={4}>No approved order is waiting for payment.</TableEmpty>}
          </tbody>
        </Table>
      </section>

      <section aria-labelledby="invoices" className="flex flex-col gap-md">
        <h2 id="invoices" className="font-title text-title-lg text-primary">
          Invoices
        </h2>
        <Table label="Invoices">
          <thead>
            <tr>
              <Th>Number</Th>
              <Th>Billed to</Th>
              <Th num>Total</Th>
              <Th>Status</Th>
              <Th num>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((i) => (
              <Tr key={i.id}>
                <Td className="font-mono text-mono-sm">{i.number}</Td>
                <Td>
                  <span className="block">{i.request.company.displayName}</span>
                  <span className="text-body-sm text-text-secondary">
                    Issued {formatDate(i.issuedOn)}
                    {i.dueOn ? ` · due ${formatDate(i.dueOn)}` : ''}
                  </span>
                </Td>
                <Td num>{money(i.totalMinor, i.currency)}</Td>
                <Td>
                  <StatusChip
                    tone={i.status === 'PAID' ? 'success' : i.status === 'ISSUED' ? 'warning' : 'neutral'}
                  >
                    {i.status === 'ISSUED' ? 'Unpaid' : i.status === 'PAID' ? 'Paid' : 'Cancelled'}
                  </StatusChip>
                  {i.cancelReason && (
                    <span className="block text-body-sm text-text-secondary">{i.cancelReason}</span>
                  )}
                </Td>
                <Td num>
                  {canWrite && open && i.status === 'ISSUED' && (
                    <ActionButton
                      url={`/api/admin/payments/invoices/${i.id}`}
                      label="Cancel"
                      variant="danger"
                      noteField="reason"
                      noteLabel="Reason (required)"
                      done="Invoice cancelled."
                    />
                  )}
                </Td>
              </Tr>
            ))}
            {!invoices.length && <TableEmpty cols={5}>No invoices yet.</TableEmpty>}
          </tbody>
        </Table>
      </section>

      <section aria-labelledby="receipts" className="flex flex-col gap-md">
        <h2 id="receipts" className="font-title text-title-lg text-primary">
          Bank receipts and refunds
        </h2>
        <Table label="Bank receipts and refunds">
          <thead>
            <tr>
              <Th>Reference</Th>
              <Th>Order</Th>
              <Th num>Received</Th>
              <Th>Status</Th>
              <Th num>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {receipts.map((p) => (
              <Tr key={p.id}>
                <Td className="font-mono text-mono-sm">
                  {p.reference}
                  <span className="block text-text-secondary">{p.invoiceNumber ?? ''}</span>
                </Td>
                <Td>
                  <span className="block">{p.request.company.displayName}</span>
                  <span className="text-body-sm text-text-secondary">
                    {p.request.role.title} · received {formatDate(p.receivedOn)}
                    {p.payerName ? ` from ${p.payerName}` : ''}
                  </span>
                </Td>
                <Td num>{money(p.amountMinor, p.currency)}</Td>
                <Td>
                  {p.reversedAt ? (
                    <StatusChip tone="neutral">Reversed: {p.reversalReason}</StatusChip>
                  ) : p.refundedAt ? (
                    <StatusChip tone="info">
                      Refunded {formatMoney(p.refundMinor!, p.currency as Currency)} · {p.refundRef}
                    </StatusChip>
                  ) : (
                    <StatusChip tone="success">Received</StatusChip>
                  )}
                </Td>
                <Td num>
                  {canWrite && open && !p.reversedAt && !p.refundedAt && (
                    <div className="flex flex-wrap justify-end gap-sm">
                      <ActionButton
                        url={`/api/admin/payments/receipts/${p.id}`}
                        label="Record refund"
                        variant="danger"
                        body={{ action: 'REFUND' }}
                        confirmTitle="Record a refund you already sent?"
                        confirmText="Send the money from the bank first, then record its reference here."
                        extra={[
                          {
                            name: 'amountMinor',
                            label: 'Amount refunded, in minor units',
                            type: 'number',
                            initial: String(p.amountMinor),
                          },
                          { name: 'reference', label: 'Bank reference of the refund', type: 'text' },
                        ]}
                        noteField="reason"
                        noteLabel="Reason (required)"
                        done="Refund recorded."
                      />
                      <ActionButton
                        url={`/api/admin/payments/receipts/${p.id}`}
                        label="Reverse"
                        body={{ action: 'REVERSE' }}
                        confirmTitle="Reverse this receipt?"
                        confirmText="For a receipt recorded by mistake or a transfer that bounced. No money moves."
                        noteField="reason"
                        noteLabel="Reason (required)"
                        done="Receipt reversed."
                      />
                    </div>
                  )}
                </Td>
              </Tr>
            ))}
            {!receipts.length && <TableEmpty cols={5}>No bank receipts recorded yet.</TableEmpty>}
          </tbody>
        </Table>
      </section>
    </div>
  )
}
