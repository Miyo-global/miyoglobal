import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { selectFee, sweepSelect } from '@/server/services/select'
import { PageHeader, Card, EmptyState } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { ListChecks } from '@/components/icons'
import { formatDate, zoneFor } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { taxFor } from '@/lib/billing-math'
import type { Currency } from '@/lib/types'
import { SelectRequestForm } from './SelectRequestForm'
import { SELECT_STATUS } from '@/lib/select-status'

export const metadata = { title: 'MIYO Select' }

export default async function SelectList({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  await sweepSelect()
  const sp = await searchParams
  const cur = ctx.company.billingCurrency as Currency
  const rows = await db.selectRequest.findMany({
    where: { companyId: ctx.company.id },
    include: { role: true, entries: true },
    orderBy: { createdAt: 'desc' },
  })
  const roles = await db.role.findMany({
    where: { companyId: ctx.company.id, status: { in: ['OPEN', 'DRAFT'] } },
    orderBy: { ref: 'asc' },
  })
  const fee = await selectFee(cur)
  const tax = taxFor(cur, ctx.company.taxId, fee)
  const zone = zoneFor(ctx.company.country)
  return (
    <div className="space-y-6">
      <PageHeader title="MIYO Select" kicker="Managed shortlist">
        The MIYO desk searches, calls and screens candidates for you, then delivers a ranked shortlist of 3 to
        5 in 7 days.
      </PageHeader>
      <SelectRequestForm
        canRequest={ctx.canAdminBilling && ctx.company.verificationStatus === 'VERIFIED'}
        blockReason={
          !ctx.canAdminBilling
            ? 'Only the company owner or an admin can request MIYO Select.'
            : ctx.company.verificationStatus !== 'VERIFIED'
              ? 'Verify your company to use MIYO Select.'
              : null
        }
        roles={roles.map((r) => ({
          id: r.id,
          title: r.title,
          ref: r.ref,
          mustHaves: json<string[]>(r.mustHaves, []),
          active: rows.some(
            (x) => x.roleId === r.id && !['CLOSED', 'CANCELLED', 'AWAITING_PAYMENT'].includes(x.status),
          ),
        }))}
        initialRole={sp.role ?? null}
        priceLine={`${formatMoney(fee, cur)} + ${cur === 'INR' ? '18% GST' : '5% VAT'} per role. Shortlist of 3–5 interested candidates within 7 days. If we can't deliver 3, we refund the fee.`}
        payLabel={`Pay ${formatMoney(fee + tax.total, cur)}`}
      />
      {rows.length === 0 ? (
        <Card>
          <EmptyState icon={ListChecks}>
            No Select requests yet. Ask the desk to shortlist a role when you need people fast.
          </EmptyState>
        </Card>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => {
            const [label, tone] = SELECT_STATUS[r.status] ?? SELECT_STATUS.SUBMITTED
            return (
              <li key={r.id}>
                <Link
                  href={`/r/select/${r.id}`}
                  className="flex flex-wrap items-center gap-3 rounded-md border border-outline bg-surface-card p-4 hover:border-navy-300"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-on-surface">{r.role.title}</p>
                    <p className="text-body-sm text-text-secondary">
                      <span className="font-mono">{r.role.ref}</span>
                      {r.dueAt ? ` · shortlist due ${formatDate(r.dueAt, zone)}` : ''}
                      {r.status === 'SHORTLIST_READY' ? ` · ${r.entries.length} candidates` : ''}
                    </p>
                  </div>
                  <StatusChip tone={tone}>{label}</StatusChip>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
