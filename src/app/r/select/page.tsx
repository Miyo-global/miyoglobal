import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { now, addDays } from '@/server/clock'
import { ownerOf, recruiterContext } from '@/server/services/company'
import { payRangeFor } from '@/server/services/matching'
import { currentTerms, draftsFor, shortlistFor, sweepSelect, type Brief } from '@/server/services/select'
import { PageHeader } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { formatDate, zoneFor } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { WORK_MODE_LABEL, type WorkMode } from '@/lib/types'
import { SELECT_STATUS } from '@/lib/select-status'
import { SELECT_START } from '@/lib/select-terms'
import { SelectRequestForm } from './SelectRequestForm'

export const metadata = { title: 'MIYO Select' }

export default async function SelectList({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  await sweepSelect()
  const sp = await searchParams
  const [rows, roles, drafts, terms, owner, t] = await Promise.all([
    db.selectRequest.findMany({
      where: { companyId: ctx.company.id },
      include: { role: true },
      orderBy: { createdAt: 'desc' },
    }),
    db.role.findMany({
      where: { companyId: ctx.company.id, status: { in: ['OPEN', 'DRAFT'] } },
      orderBy: { ref: 'asc' },
    }),
    draftsFor(ctx),
    currentTerms(ctx),
    ownerOf(ctx.company.id),
    now(),
  ])
  const zone = zoneFor(ctx.company.country)
  // Count only people the company can still open, the same way the order page does.
  const cards = new Map(
    await Promise.all(
      rows
        .filter((r) => r.status === 'SHORTLIST_READY')
        .map(
          async (r) =>
            [r.id, (await shortlistFor(ctx.company.id, r.id)).items.filter((i) => i.available)] as const,
        ),
    ),
  )
  const verified = ctx.company.verificationStatus === 'VERIFIED'
  const live = rows.filter((r) => !['CLOSED', 'CANCELLED'].includes(r.status))
  const past = rows.filter((r) => ['CLOSED', 'CANCELLED'].includes(r.status))
  const list = (items: typeof rows) => (
    <ul className="divide-y divide-outline border-y border-outline">
      {items.map((r) => {
        const [label, tone] = SELECT_STATUS[r.status] ?? SELECT_STATUS.SUBMITTED
        const late = ['SUBMITTED', 'IN_PROGRESS'].includes(r.status) && r.dueAt && r.dueAt < t
        const shown = cards.get(r.id) ?? []
        const pending = shown.filter((e) => e.decision === 'PENDING').length
        return (
          <li key={r.id}>
            <Link
              href={`/r/select/${r.id}`}
              className="flex flex-wrap items-center gap-md px-xs py-lg hover:bg-surface-card"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-body-md font-semibold text-primary">{r.role.title}</span>
                <span className="block text-body-sm text-text-secondary">
                  {r.status === 'AWAITING_PAYMENT'
                    ? 'Brief approved. Nothing starts until the test payment.'
                    : r.status === 'SHORTLIST_READY'
                      ? pending
                        ? `${pending} of ${shown.length} waiting for your answer`
                        : 'You answered on everyone'
                      : late
                        ? `Was due ${formatDate(r.dueAt!, zone)}. The desk owes you a delivery or a refund.`
                        : r.dueAt && live.includes(r)
                          ? `Due ${formatDate(r.dueAt, zone)}`
                          : r.closedAt
                            ? `Ended ${formatDate(r.closedAt, zone)}`
                            : ''}
                </span>
              </span>
              <StatusChip tone={late ? 'warning' : tone}>{late ? 'Overdue' : label}</StatusChip>
            </Link>
          </li>
        )
      })}
    </ul>
  )
  return (
    <div className="flex flex-col gap-2xl">
      <PageHeader title="MIYO Select">
        Give us one role. Our recruiters screen people, confirm they want it, and show you 3 to 5 within seven
        days.
      </PageHeader>
      {live.length > 0 && (
        <section aria-labelledby="live">
          <h2 id="live" className="mb-md font-title text-title-lg text-primary">
            Open searches
          </h2>
          {list(live)}
        </section>
      )}
      <section
        aria-labelledby="new"
        className="rounded-md border border-outline bg-surface-card p-lg sm:p-xl"
      >
        <h2 id="new" className="font-title text-title-lg text-primary">
          Start a hiring brief
        </h2>
        <p className="mt-xs max-w-prose text-body-sm text-text-secondary">
          {formatMoney(terms.feeMinor, terms.currency)} plus tax per role. No unlocks, no placement fee.
          Example price, test payment only. {SELECT_START}
        </p>
        <SelectRequestForm
          blockReason={
            !verified
              ? 'Verify your company before you order a search.'
              : !ctx.hasSeat
                ? 'You need a seat to write a brief.'
                : roles.length === 0
                  ? 'Add a role first.'
                  : null
          }
          blockHref={!verified ? '/r/company/verify' : roles.length === 0 ? '/r/roles/new' : null}
          canPay={ctx.canAdminBilling}
          ownerName={owner?.user.fullName ?? 'your company owner'}
          terms={terms}
          dueIfPaidNow={formatDate(addDays(t, terms.days), zone)}
          zoneLabel={zone.label}
          initialRole={sp.role ?? null}
          roles={roles.map((r) => ({
            id: r.id,
            title: r.title,
            ref: r.ref,
            facts: `${r.city}, ${WORK_MODE_LABEL[r.workMode as WorkMode]} · ${payRangeFor(r)} · can wait up to ${r.noticeMaxDays} days`,
            mustHaves: json<string[]>(r.mustHaves, []).slice(0, 3),
            draft: (() => {
              const d =
                drafts.find((x) => x.roleId === r.id)?.brief ??
                live.find((x) => x.roleId === r.id && x.status === 'AWAITING_PAYMENT')?.brief
              return d ? json<Brief | null>(d, null) : null
            })(),
            active: live.some((x) => x.roleId === r.id && x.status !== 'AWAITING_PAYMENT'),
          }))}
        />
      </section>
      {past.length > 0 && (
        <section aria-labelledby="past">
          <h2 id="past" className="mb-md font-title text-title-lg text-primary">
            Finished
          </h2>
          {list(past)}
        </section>
      )}
    </div>
  )
}
