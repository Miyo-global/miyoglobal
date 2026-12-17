import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { formatMoney } from '@/lib/money'
import type { SelectReport } from '@/server/services/select-report'

/** "3 of 4 (75%)", or a dash when there is nothing to divide by. */
const part = (n: number, of: number) =>
  of ? `${n} of ${of} (${Math.round((100 * n) / of)}%)` : 'No data yet'

export function SelectNumbers({
  report: { rows, totals: n },
  live = false,
}: {
  report: SelectReport
  /** Verified workspace: only bank receipts count as money; test-payment lines are left out. */
  live?: boolean
}) {
  const lines: [string, string][] = [
    ...(live ? [] : ([['Orders with a test payment, after refunds', String(n.paid)]] as [string, string][])),
    ['Refunded orders', String(n.refunded)],
    ['Companies with a paid order', String(n.payingCompanies)],
    ['Of those, ordered again', part(n.repeatCompanies, n.payingCompanies)],
    ['Delivered on time', part(n.onTime, n.due)],
    ['Picked for interview', part(n.selected, n.delivered)],
    ['Interviews booked', part(n.scheduled, n.selected)],
    ['Interviews held', part(n.held, n.scheduled)],
    ...(live
      ? []
      : ([
          [
            'Test fees, before tax',
            `${formatMoney(n.testFees.INR, 'INR')} and ${formatMoney(n.testFees.AED, 'AED')}`,
          ],
          [
            'Test refunds, before tax',
            `${formatMoney(n.testRefunds.INR, 'INR')} and ${formatMoney(n.testRefunds.AED, 'AED')}`,
          ],
        ] as [string, string][])),
  ]
  return (
    <div className="flex flex-col gap-lg">
      <p className="rounded-lg border border-outline bg-surface-card px-lg py-md text-body-md text-on-surface">
        Bank receipts recorded:{' '}
        <strong className="tabular">{n.realReceipts === 0 ? 'none' : n.realReceipts}</strong>.{' '}
        {live
          ? 'Money is counted only from recorded bank receipts.'
          : 'Everything else here is sample activity with test payments.'}
      </p>
      <dl className="grid gap-x-2xl rounded-xl border border-outline bg-surface-card px-5 py-sm text-body-sm sm:grid-cols-2 sm:px-[26px]">
        {lines.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-lg border-b border-outline py-md last:border-b-0">
            <dt className="text-text-secondary">{k}</dt>
            <dd className="tabular text-right font-semibold text-on-surface">{v}</dd>
          </div>
        ))}
      </dl>

      <Table label="Select by role">
        <thead>
          <tr>
            <Th>Role</Th>
            <Th>Payment</Th>
            <Th num>Agreed</Th>
            <Th num>Withdrew</Th>
            <Th num>Delivered</Th>
            <Th num>Picked</Th>
            <Th num>Booked</Th>
            <Th num>Held</Th>
            <Th num>Hired</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <Tr key={r.id}>
              <Td>
                <span className="block font-semibold text-on-surface">{r.role}</span>
                <span className="text-body-sm text-text-secondary">{r.company}</span>
              </Td>
              <Td>{r.paid ? 'Test paid' : r.refunded ? 'Refunded' : 'Not paid'}</Td>
              <Td num>{r.agreed}</Td>
              <Td num>{r.withdrew}</Td>
              <Td num>{r.delivered}</Td>
              <Td num>{r.selected}</Td>
              <Td num>{r.scheduled}</Td>
              <Td num>{r.held}</Td>
              <Td num>{r.hired}</Td>
            </Tr>
          ))}
          {!rows.length && <TableEmpty cols={9}>No orders yet.</TableEmpty>}
        </tbody>
      </Table>
    </div>
  )
}
