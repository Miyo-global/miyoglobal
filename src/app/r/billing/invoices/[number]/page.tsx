import { Logo } from '@/components/shell/Wordmark'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { track } from '@/server/events'
import { formatDate } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { PrintButton } from './PrintButton'

export const metadata = { title: 'Invoice' }

export default async function InvoicePage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const inv = await db.invoice.findFirst({
    where: { number, payment: { companyId: ctx.company.id } },
    include: { payment: true },
  })
  if (!inv)
    return (
      <div className="py-16 text-center">
        <h1 className="font-headline text-headline-lg-mobile text-primary">Invoice not found.</h1>
      </div>
    )
  await track('invoice_viewed', {}, { userId: u.id, companyId: ctx.company.id })
  const cur = inv.payment.currency as 'INR' | 'AED'
  const lines = json<{ description: string; amountMinor: number; tax?: boolean }[]>(inv.lines, [])
  const billed = json<{ name: string; address: string; taxId: string | null }>(inv.billedTo, {
    name: '',
    address: '',
    taxId: null,
  })
  const m = (x: number) => formatMoney(x, cur, { decimals: true })
  const seller =
    cur === 'INR'
      ? {
          name: 'Miyo Global Private Limited',
          addr: 'Hyderabad, Telangana, India',
          id: 'GSTIN to be confirmed',
        }
      : {
          name: 'Prime Assets Education & Training Ltd.',
          addr: 'Ras Al Khaimah, United Arab Emirates',
          id: 'TRN to be confirmed',
        }
  return (
    <div className="mx-auto max-w-[800px] space-y-4">
      <div className="no-print flex justify-end">
        <PrintButton />
      </div>
      <article className="rounded-md border border-outline bg-surface-card p-2xl print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-outline pb-6">
          <div className="flex items-start gap-sm">
            <Logo />
            <div>
              <p className="font-headline text-title-lg text-primary">MIYO Global</p>
              <p className="text-body-sm text-on-surface">{seller.name}</p>
              <p className="text-body-sm text-on-surface">{seller.addr}</p>
              <p className="font-mono text-body-sm text-on-surface">{seller.id}</p>
            </div>
          </div>
          <div className="text-right">
            <h1 className="font-headline text-headline-md uppercase text-primary">
              {inv.taxType === 'GST' ? 'Tax invoice' : 'Tax invoice (VAT)'}
            </h1>
            <p className="font-mono text-body-md">{inv.number}</p>
            <p className="text-body-sm text-on-surface">Issued {formatDate(inv.issuedAt)}</p>
          </div>
        </header>
        <section className="mt-6">
          <p className="text-label-sm tracking-wider uppercase text-text-secondary">Billed to</p>
          <p className="mt-1 text-body-md font-semibold text-on-surface">{billed.name}</p>
          <p className="text-body-sm text-on-surface">{billed.address}</p>
          {billed.taxId && (
            <p className="font-mono text-body-sm text-on-surface">
              {cur === 'INR' ? 'GSTIN' : 'TRN'} {billed.taxId}
            </p>
          )}
        </section>
        <table className="mt-6 w-full text-body-sm">
          <thead>
            <tr className="border-b border-outline bg-surface-container text-left text-primary">
              <th className="px-sm py-sm font-semibold">Description</th>
              <th className="px-sm py-sm text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={i} className="border-b border-outline">
                <td className={l.tax ? 'py-2 text-text-secondary' : 'py-2 text-on-surface'}>
                  {l.description}
                </td>
                <td className="py-2 text-right font-mono">{m(l.amountMinor)}</td>
              </tr>
            ))}
            {inv.payment.status === 'REFUNDED' && (
              <tr className="border-b border-outline">
                <td className="py-2 text-danger">
                  Credit note: refund {inv.payment.refundNote ? `(${inv.payment.refundNote})` : ''}
                </td>
                <td className="py-2 text-right font-mono text-danger">-{m(inv.payment.totalMinor)}</td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr>
              <td className="pt-3 text-on-surface">Subtotal</td>
              <td className="pt-3 text-right font-mono">{m(inv.payment.amountMinor)}</td>
            </tr>
            <tr>
              <td className="text-on-surface">
                {inv.taxType} {inv.taxRateBp / 100}%
              </td>
              <td className="text-right font-mono">{m(inv.payment.taxMinor)}</td>
            </tr>
            <tr className="text-body-md font-semibold text-on-surface">
              <td className="pt-2">Total</td>
              <td className="pt-2 text-right font-mono">{m(inv.payment.totalMinor)}</td>
            </tr>
          </tfoot>
        </table>
        {inv.payment.status === 'REFUNDED' && (
          <section
            aria-labelledby="cn-h"
            className="mt-6 rounded border border-danger/40 p-4 print:break-inside-avoid"
            data-testid="credit-note"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="cn-h" className="text-title-md text-primary">
                Credit note <span className="font-mono">CN-{inv.number}</span>
              </h2>
              {inv.payment.refundedAt && (
                <span className="font-mono text-mono-sm text-text-secondary">
                  Issued {formatDate(inv.payment.refundedAt)}
                </span>
              )}
            </div>
            <p className="mt-1 text-body-sm text-on-surface">
              Against invoice <span className="font-mono">{inv.number}</span>
              {inv.payment.refundNote ? `. Reason: ${inv.payment.refundNote}` : ''}.
            </p>
            <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-1 text-body-sm">
              <dt>Credit, before tax</dt>
              <dd className="text-right font-mono">-{m(inv.payment.amountMinor)}</dd>
              <dt>
                {inv.taxType} {inv.taxRateBp / 100}% reversed
              </dt>
              <dd className="text-right font-mono">-{m(inv.payment.taxMinor)}</dd>
              <dt className="font-semibold">Total credited</dt>
              <dd className="text-right font-mono font-semibold text-danger">-{m(inv.payment.totalMinor)}</dd>
              <dt className="font-semibold">Balance after credit</dt>
              <dd className="text-right font-mono font-semibold">{m(0)}</dd>
            </dl>
          </section>
        )}
        <p className="mt-6 text-body-sm text-on-surface">
          Paid by{' '}
          {inv.payment.method === 'CARD'
            ? `card ending ${inv.payment.methodLast4OrHandle}`
            : inv.payment.method === 'UPI'
              ? `UPI ${inv.payment.methodLast4OrHandle}`
              : 'bank transfer'}
          {inv.payment.paidAt ? ` on ${formatDate(inv.payment.paidAt)}` : ''}.
        </p>
        <p className="mt-1 text-body-sm text-text-secondary">
          Demo invoice generated by the MIYO beta. Seller tax numbers are placeholders.
        </p>
      </article>
    </div>
  )
}
