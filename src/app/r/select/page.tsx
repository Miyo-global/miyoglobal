import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { now, addDays } from '@/server/clock'
import { ownerOf, recruiterContext } from '@/server/services/company'
import { payRangeFor } from '@/server/services/matching'
import { currentTerms, draftsFor, shortlistFor, sweepSelect, type Brief } from '@/server/services/select'
import { PageHeader, RowList, Section } from '@/components/ui/Misc'
import { Briefcase, ChevronRight, Clock, ListChecks } from '@/components/icons'
import { cn } from '@/lib/cn'
import { currentWorkspace } from '@/server/workspace'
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
  const [rows, roles, drafts, terms, owner, t, ws] = await Promise.all([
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
    currentWorkspace(),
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
  const owners = await db.user.findMany({
    where: { id: { in: rows.map((r) => r.assignedAdminId).filter((x): x is string => !!x) } },
    select: { id: true, fullName: true },
  })
  const liveRows = live
  const LIVE_WS = ws === 'LIVE'
  const STAGES = ['AWAITING_PAYMENT', 'SUBMITTED', 'IN_PROGRESS', 'SHORTLIST_READY', 'CLOSED']
  const list = (items: typeof rows, label: string) => (
    <RowList label={label}>
      {items.map((r) => {
        const [statusLabel, tone] = SELECT_STATUS[r.status] ?? SELECT_STATUS.SUBMITTED
        const late = ['SUBMITTED', 'IN_PROGRESS'].includes(r.status) && r.dueAt && r.dueAt < t
        const shown = cards.get(r.id) ?? []
        const pending = shown.filter((e) => e.decision === 'PENDING').length
        const owner = owners.find((o) => o.id === r.assignedAdminId)?.fullName
        const stage = Math.max(0, STAGES.indexOf(r.status))
        return (
          <li key={r.id}>
            <Link
              href={`/r/select/${r.id}`}
              className="grid gap-x-lg gap-y-sm px-5 py-lg hover:bg-surface sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-[26px]"
            >
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-sm">
                  <span className="font-heading text-title-md text-primary">{r.role.title}</span>
                  <StatusChip tone={late ? 'warning' : tone}>{late ? 'Overdue' : statusLabel}</StatusChip>
                </span>
                <span className="mt-xs block text-body-sm text-on-surface">
                  {r.status === 'AWAITING_PAYMENT'
                    ? LIVE_WS
                      ? 'Brief approved. Nothing starts until the payment is confirmed.'
                      : 'Brief approved. Nothing starts until the test payment.'
                    : r.status === 'SHORTLIST_READY'
                      ? pending
                        ? `${pending} of ${shown.length} waiting for your answer`
                        : 'You answered on everyone'
                      : late
                        ? `Was due ${formatDate(r.dueAt!, zone)}. The desk owes you a delivery or a refund.`
                        : r.dueAt && liveRows.includes(r)
                          ? `Due ${formatDate(r.dueAt, zone)}`
                          : r.closedAt
                            ? `Ended ${formatDate(r.closedAt, zone)}`
                            : ''}
                </span>
                <span className="mt-xs block text-label-sm text-text-secondary">
                  {r.role.ref}
                  {owner ? ` · run by ${owner}` : ''}
                </span>
              </span>
              {liveRows.includes(r) && (
                <span className="flex items-center gap-sm sm:w-[180px]">
                  <span className="flex flex-1 gap-[3px]" aria-hidden>
                    {[0, 1, 2, 3].map((i) => (
                      <span
                        key={i}
                        className={cn(
                          'h-1.5 flex-1 rounded-full',
                          i <= stage ? 'bg-brand-gold' : 'bg-surface-container',
                        )}
                      />
                    ))}
                  </span>
                  <span className="tabular text-label-sm text-text-secondary">
                    Step {Math.min(stage + 1, 4)} of 4
                  </span>
                  <ChevronRight size={18} className="text-text-secondary" aria-hidden />
                </span>
              )}
            </Link>
          </li>
        )
      })}
    </RowList>
  )
  return (
    <div className="flex flex-col gap-2xl">
      <PageHeader title="MIYO Select">
        Give us one role. Our recruiters screen people, confirm they want it, and show you 3 to 5 within seven
        days.
      </PageHeader>
      <ul className="-mt-xl grid gap-md sm:grid-cols-3" aria-label="How Select works">
        {(
          [
            [Briefcase, 'One role', 'You write three must-haves and pick interview times.'],
            [ListChecks, '3 to 5 screened people', 'Each one meets your must-haves and agreed to be shown.'],
            [Clock, 'Seven days', SELECT_START],
          ] as const
        ).map(([Icon, title, body]) => (
          <li key={title} className="flex items-start gap-md">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-[14px] border border-outline bg-surface-card text-primary">
              <Icon size={20} strokeWidth={1.75} aria-hidden />
            </span>
            <span>
              <span className="block text-label-lg text-primary">{title}</span>
              <span className="block text-body-sm text-text-secondary">{body}</span>
            </span>
          </li>
        ))}
      </ul>
      {live.length > 0 && (
        <Section title="Your orders" description="Progress, who runs each search and what is due next.">
          {list(live, 'Open searches')}
        </Section>
      )}
      <Section
        title="Start a hiring brief"
        description={`${formatMoney(terms.feeMinor, terms.currency)} plus tax per role. No unlocks, no placement fee.${LIVE_WS ? '' : ' Example price, test payment only.'} Your answers are saved as a draft until someone approves.`}
      >
        <SelectRequestForm
          live={LIVE_WS}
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
      </Section>
      {past.length > 0 && <Section title="Finished">{list(past, 'Finished searches')}</Section>}
    </div>
  )
}
