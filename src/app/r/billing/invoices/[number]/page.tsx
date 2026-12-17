import { Logo } from '@/components/shell/Wordmark'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { track } from '@/server/events'
import { formatDate } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { PrintButton } from './PrintButton'
import Link from 'next/link'
import { ArrowLeft } from '@/components/icons'
import { StatusChip } from '@/components/ui/Chips'
import { currentWorkspace } from '@/server/workspace'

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
        <h1 className="font-heading text-h1 text-primary">Invoice not found.</h1>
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
  const status =
    inv.payment.status === 'REFUNDED'
      ? (['Refunded', 'neutral'] as const)
      : inv.payment.status === 'SUCCEEDED'
        ? (['Paid', 'success'] as const)
        : (['Not paid', 'warning'] as const)
  const sample = (await currentWorkspace()) !== 'LIVE'
  return (
    <div className="mx-auto flex w-full max-w-[820px] flex-col gap-lg print:max-w-none">
      <div className="no-print flex flex-wrap items-center justify-between gap-md">
        <Link
          href="/r/billing"
          className="inline-flex min-h-[44px] items-center gap-xs text-label-md text-primary"
        >
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden /> Billing
        </Link>
        <PrintButton />
      </div>
      {/* ponytail: page-scoped print rule hides the app shell; move to a no-print class on the shell if more pages print. */}
      <style media="print">{`body * { visibility: hidden !important; } [data-invoice], [data-invoice] * { visibility: visible !important; } [data-invoice] { position: absolute; left: 0; top: 0; width: 100%; }`}</style>
      <article
        data-invoice
        className="rounded-xl border border-outline bg-surface-card p-5 sm:p-2xl print:rounded-none print:border-0 print:p-0"
      >
        {sample && (
          <p className="mb-lg rounded-lg border border-gold-container bg-gold-container px-md py-sm text-label-md text-on-gold-container print:border-stone-400 print:bg-transparent print:text-primary">
            SAMPLE. Demo invoice from the MIYO sample workspace. Not a tax document and not a request for
            payment.
          </p>
        )}
        <header className="flex flex-wrap items-start justify-between gap-lg border-b border-outline pb-lg">
          <div className="flex items-start gap-sm">
            <Logo />
            <div className="text-body-sm text-on-surface">
              <p className="font-heading text-title-lg text-primary">MIYO Global</p>
              <p>{seller.name}</p>
              <p>{seller.addr}</p>
              <p>{seller.id}</p>
            </div>
          </div>
          <div className="sm:text-right">
            <h1 className="font-heading text-h2 text-primary">
              {inv.taxType === 'GST' ? 'Tax invoice' : 'Tax invoice (VAT)'}
            </h1>
            <p className="tabular text-body-md text-on-surface">{inv.number}</p>
            <p className="mt-xs">
              <StatusChip tone={status[1]}>{status[0]}</StatusChip>
            </p>
          </div>
        </header>
        <div className="grid gap-lg border-b border-outline py-lg sm:grid-cols-2">
          <section>
            <p className="text-label-sm text-text-secondary">Billed to</p>
            <p className="mt-xs text-body-md font-semibold text-on-surface">{billed.name}</p>
            <p className="whitespace-pre-line text-body-sm text-on-surface">{billed.address}</p>
            {billed.taxId && (
              <p className="text-body-sm text-on-surface">
                {cur === 'INR' ? 'GSTIN' : 'TRN'} {billed.taxId}
              </p>
            )}
          </section>
          <dl className="grid grid-cols-[auto_1fr] gap-x-lg gap-y-xs text-body-sm sm:justify-self-end">
            <dt className="text-text-secondary">Issued</dt>
            <dd className="tabular">{formatDate(inv.issuedAt)}</dd>
            <dt className="text-text-secondary">Reference</dt>
            <dd className="tabular break-all">{inv.payment.providerRef}</dd>
            <dt className="text-text-secondary">Currency</dt>
            <dd>{cur}</dd>
          </dl>
        </div>
        <table className="mt-lg w-full text-body-sm">
          <thead>
            <tr className="border-b border-outline text-left text-text-secondary">
              <th className="py-sm font-semibold">Description</th>
              <th className="py-sm text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={i} className="border-b border-outline">
                <td className={l.tax ? 'py-sm pr-md text-text-secondary' : 'py-sm pr-md text-on-surface'}>
                  {l.description}
                </td>
                <td className="tabular py-sm text-right">{m(l.amountMinor)}</td>
              </tr>
            ))}
            {inv.payment.status === 'REFUNDED' && (
              <tr className="border-b border-outline">
                <td className="py-sm pr-md text-danger">
                  Credit note: refund {inv.payment.refundNote ? `(${inv.payment.refundNote})` : ''}
                </td>
                <td className="tabular py-sm text-right text-danger">-{m(inv.payment.totalMinor)}</td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr>
              <td className="pt-md text-on-surface">Subtotal</td>
              <td className="tabular pt-md text-right">{m(inv.payment.amountMinor)}</td>
            </tr>
            <tr>
              <td className="pt-xs text-on-surface">
                {inv.taxType} {inv.taxRateBp / 100}%
              </td>
              <td className="tabular pt-xs text-right">{m(inv.payment.taxMinor)}</td>
            </tr>
            <tr className="text-title-md text-primary">
              <td className="pt-md">Total</td>
              <td className="tabular pt-md text-right">{m(inv.payment.totalMinor)}</td>
            </tr>
          </tfoot>
        </table>
        {inv.payment.status === 'REFUNDED' && (
          <section
            aria-labelledby="cn-h"
            className="mt-lg rounded-lg border border-danger/40 p-lg print:break-inside-avoid"
            data-testid="credit-note"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="cn-h" className="text-title-md text-primary">
                Credit note <span>CN-{inv.number}</span>
              </h2>
              {inv.payment.refundedAt && (
                <span className="text-label-sm text-text-secondary">
                  Issued {formatDate(inv.payment.refundedAt)}
                </span>
              )}
            </div>
            <p className="mt-1 text-body-sm text-on-surface">
              Against invoice <span>{inv.number}</span>
              {inv.payment.refundNote ? `. Reason: ${inv.payment.refundNote}` : ''}.
            </p>
            <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-1 text-body-sm">
              <dt>Credit, before tax</dt>
              <dd className="text-right">-{m(inv.payment.amountMinor)}</dd>
              <dt>
                {inv.taxType} {inv.taxRateBp / 100}% reversed
              </dt>
              <dd className="text-right">-{m(inv.payment.taxMinor)}</dd>
              <dt className="font-semibold">Total credited</dt>
              <dd className="text-right font-semibold text-danger">-{m(inv.payment.totalMinor)}</dd>
              <dt className="font-semibold">Balance after credit</dt>
              <dd className="text-right font-semibold">{m(0)}</dd>
            </dl>
          </section>
        )}
        <p className="mt-xl border-t border-outline pt-md text-body-sm text-on-surface">
          Paid by{' '}
          {inv.payment.method === 'CARD'
            ? `card ending ${inv.payment.methodLast4OrHandle}`
            : inv.payment.method === 'UPI'
              ? `UPI ${inv.payment.methodLast4OrHandle}`
              : 'bank transfer'}
          {inv.payment.paidAt ? ` on ${formatDate(inv.payment.paidAt)}` : ''}.
        </p>
        <p className="mt-xs text-body-sm text-text-secondary">
          Demo invoice generated by the MIYO beta. Seller tax numbers are placeholders.
        </p>
      </article>
    </div>
  )
}
