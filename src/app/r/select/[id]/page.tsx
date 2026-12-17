import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { recruiterContext } from '@/server/services/company'
import { CANCELLABLE, EMPTY_BRIEF, shortlistFor, sweepSelect, type Brief } from '@/server/services/select'
import { Card, Banner, DefList, PageHeader, Stats } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { LinkButton } from '@/components/ui/Button'
import { ArrowLeft, Check, FileText } from '@/components/icons'
import { cn } from '@/lib/cn'
import { AppError } from '@/lib/errors'
import { formatDate, formatDateTimeLong, formatSlot, zoneFor } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { SELECT_STATUS } from '@/lib/select-status'
import { SELECT_REMEDY } from '@/lib/select-terms'
import type { Currency } from '@/lib/types'
import { ShortlistCard } from './ShortlistCard'
import { CancelOrder } from './CancelOrder'

export const metadata = { title: 'MIYO Select' }

const OUTCOME: Record<string, string> = {
  HIRED: 'Closed after a hire.',
  NO_HIRE: 'Closed without a hire.',
  CANCELLED: 'Cancelled.',
}

export default async function SelectDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  await sweepSelect()
  const data = await shortlistFor(ctx.company.id, id).catch((e) => {
    if (e instanceof AppError && e.code === 'NOT_FOUND') notFound()
    throw e
  })
  const { request: r, items, owed } = data
  const t = await now()
  const zone = zoneFor(ctx.company.country)
  const [desk, payment] = await Promise.all([
    r.assignedAdminId ? db.user.findUnique({ where: { id: r.assignedAdminId } }) : null,
    r.paymentId ? db.payment.findUnique({ where: { id: r.paymentId } }) : null,
  ])
  const transferPending =
    r.status === 'AWAITING_PAYMENT' &&
    (
      await db.payment.findMany({
        where: { companyId: ctx.company.id, purpose: 'SELECT_FEE', status: 'PENDING' },
        include: { checkoutSession: true },
      })
    ).some((p) => json<{ selectRequestId?: string }>(p.checkoutSession?.payload, {}).selectRequestId === r.id)
  const stats = json<{ scored: number; contacted: number; interested: number; screened: number }>(r.stats, {
    scored: 0,
    contacted: 0,
    interested: 0,
    screened: 0,
  })
  const brief = json<Brief>(r.brief, EMPTY_BRIEF)
  const working = ['SUBMITTED', 'IN_PROGRESS'].includes(r.status)
  const late = working && !!r.dueAt && r.dueAt < t
  const booked = items.some((i) => i.available && i.match?.state === 'BOOKED')
  const [label, tone] = SELECT_STATUS[r.status] ?? SELECT_STATUS.SUBMITTED
  const shown = items.filter((i) => i.available)
  const left = shown.filter((i) => i.decision === 'PENDING').length
  const requested = shown.filter((i) => i.decision === 'INTERVIEW').length
  const bookedN = shown.filter((i) => i.match?.state === 'BOOKED' || i.match?.state === 'HIRED').length
  const ended = r.status === 'CLOSED' || r.status === 'CANCELLED'
  const steps: [string, boolean][] = [
    ['Brief approved', !!r.approvedAt],
    ['Payment confirmed', r.status !== 'AWAITING_PAYMENT' && (!!r.paymentId || !!r.dueAt)],
    ['Screening complete', !!r.shortlistSharedAt],
    ['Shortlist delivered', !!r.shortlistSharedAt],
    ['Interview booked', booked],
  ]
  const current = steps.findIndex(([, done]) => !done)
  return (
    <div className="flex flex-col gap-xl">
      <Link
        href="/r/select"
        className="inline-flex min-h-[44px] w-fit items-center gap-xs text-label-md text-primary"
      >
        <ArrowLeft size={16} strokeWidth={1.75} aria-hidden /> MIYO Select
      </Link>
      <PageHeader
        title={r.shortlistSharedAt ? 'Your Select shortlist' : 'Your Select search'}
        actions={
          <>
            <StatusChip tone={late ? 'warning' : tone}>{late ? 'Overdue' : label}</StatusChip>
            <LinkButton href="#brief" variant="secondary">
              View brief <FileText size={18} strokeWidth={1.75} aria-hidden />
            </LinkButton>
          </>
        }
      >
        {r.role.title} · {r.role.city}
        <span className="block text-body-sm">
          {r.role.ref} · {formatMoney(r.feeMinor, r.feeCurrency as Currency)} plus tax
        </span>
      </PageHeader>

      <div className="-mt-lg grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
        <div className="flex min-w-0 flex-col gap-lg">
          {r.status === 'AWAITING_PAYMENT' && (
            <Banner
              tone="warning"
              title={transferPending ? 'We are checking your bank transfer' : 'Nothing has started yet'}
              action={
                ctx.canAdminBilling &&
                !transferPending && (
                  <LinkButton href={`/r/select?role=${r.roleId}`} size="sm">
                    Check and pay
                  </LinkButton>
                )
              }
            >
              {transferPending
                ? 'There is nothing more to pay. The seven days begin when the desk confirms it.'
                : 'The seven days begin when the test payment goes through.'}
            </Banner>
          )}
          {working && r.dueAt && (
            <Banner tone={late ? 'warning' : 'info'} title={late ? 'This shortlist is late' : undefined}>
              {late
                ? `It was due ${formatDate(r.dueAt, zone)}. The desk owes you the shortlist or your fee back. ${SELECT_REMEDY}`
                : `Your shortlist is due by ${formatDateTimeLong(r.dueAt, zone)}. We will notify you here.`}
            </Banner>
          )}
          {ended && (
            <Banner tone="info">
              {OUTCOME[r.outcome ?? ''] ?? 'Closed.'}
              {payment?.status === 'REFUNDED' ? ' The fee was refunded.' : ''}
            </Banner>
          )}

          {items.length > 0 && (
            <section aria-labelledby="people" className="flex flex-col gap-md">
              <div>
                <h2 id="people" className="font-heading text-h2 text-primary">
                  {left
                    ? `${left} ${left === 1 ? 'person is' : 'people are'} waiting for your answer`
                    : 'Everyone on your shortlist'}
                </h2>
                <p className="mt-xs text-body-sm text-text-secondary">
                  Shared {r.shortlistSharedAt && formatDate(r.shortlistSharedAt, zone)}. Everyone here agreed
                  to be shown to you for this role. Interview and Pass cost nothing extra.
                </p>
              </div>
              {items.map((item) =>
                item.available ? (
                  <ShortlistCard
                    key={item.id}
                    item={item}
                    watermark={`Viewed by ${ctx.company.displayName} · ${formatDate(t, zone)}`}
                    canDecide={r.status === 'SHORTLIST_READY' && ctx.hasSeat}
                    checked={item.availabilityCheckedAt ? formatDate(item.availabilityCheckedAt, zone) : null}
                    booked={item.match?.when ? formatSlot(item.match.when, zone) : null}
                  />
                ) : (
                  <Card key={item.id} testId="shortlist-gone" className="border-dashed bg-surface">
                    <p className="text-body-md font-semibold text-on-surface">No longer available</p>
                    <p className="text-body-sm text-text-secondary">
                      This person is not available any more, so we removed their details.
                      {owed > 0 && ' The desk is looking for someone else.'}
                    </p>
                  </Card>
                ),
              )}
              {owed > 0 && shown.length < 3 && (
                <p className="text-body-sm text-text-secondary">{SELECT_REMEDY}</p>
              )}
            </section>
          )}

          {working && (
            <Card>
              <h2 className="font-heading text-h2 text-primary">The search so far</h2>
              {stats.scored > 0 ? (
                <>
                  <p className="sr-only">
                    So far the desk has looked at {stats.scored} profiles, contacted {stats.contacted}, and
                    screened {stats.screened}.
                  </p>
                  <Stats
                    className="mt-lg"
                    items={[
                      { label: 'Profiles looked at', value: stats.scored },
                      { label: 'Contacted', value: stats.contacted },
                      { label: 'Screened', value: stats.screened },
                    ]}
                  />
                </>
              ) : (
                <p className="mt-sm text-body-md text-text-secondary">
                  The desk has not logged any searching yet. Figures appear here as they work.
                </p>
              )}
            </Card>
          )}

          <Card>
            <div id="brief" className="scroll-mt-xl">
              <h2 className="font-heading text-h2 text-primary">
                The brief{r.briefVersion > 1 ? `, version ${r.briefVersion}` : ''}
              </h2>
            </div>
            <div className="mt-md">
              <DefList
                items={[
                  [
                    'Must-haves',
                    <ul key="m" className="flex flex-col gap-xs">
                      {brief.mustHaves.map((m) => (
                        <li key={m} className="flex gap-sm">
                          <Check
                            size={18}
                            strokeWidth={2.2}
                            className="mt-[3px] shrink-0 text-success"
                            aria-hidden
                          />
                          {m}
                        </li>
                      ))}
                    </ul>,
                  ],
                  ['Deal-breakers', brief.dealBreakers || 'None'],
                  [
                    'Interview times',
                    brief.interviewAvailability.length
                      ? `${brief.interviewAvailability.join(', ')} ${zone.label}`
                      : 'To be agreed',
                  ],
                  ...(r.approvedAt
                    ? [['Approved', formatDateTimeLong(r.approvedAt, zone)] as [string, string]]
                    : []),
                ]}
              />
            </div>
            {CANCELLABLE.includes(r.status) && !r.entries.length && ctx.canAdminBilling && (
              <CancelOrder id={r.id} paid={!!r.paymentId} transferPending={transferPending} />
            )}
          </Card>
        </div>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-xl" aria-label="Order summary">
          <div className="rounded-xl bg-primary p-[26px] text-on-primary">
            <p className="text-label-md text-navy-100">MIYO Select</p>
            <h2 className="mt-sm font-heading text-h2 text-on-primary">
              {r.shortlistSharedAt
                ? `${shown.length} ${shown.length === 1 ? 'candidate' : 'candidates'} ready`
                : r.status === 'AWAITING_PAYMENT'
                  ? 'Waiting for payment'
                  : ended
                    ? 'This search has ended'
                    : r.dueAt
                      ? `Due ${formatDate(r.dueAt, zone)}`
                      : 'Search running'}
            </h2>
            <p className="mt-sm text-body-sm text-navy-100">
              {r.shortlistSharedAt
                ? left
                  ? `These candidates agreed to appear here. ${left} still ${left === 1 ? 'needs' : 'need'} your Interview or Pass. We coordinate the interviews you request.`
                  : 'These candidates agreed to appear here. You answered on everyone. We coordinate the interviews you request.'
                : r.status === 'AWAITING_PAYMENT'
                  ? 'The seven days start when the brief is approved and the payment is confirmed.'
                  : ended
                    ? 'The shortlist stays here for your records.'
                    : 'The desk is screening people against your must-haves and asking each one before showing them to you.'}
            </p>
          </div>

          <Card className="flex flex-col gap-md">
            <h2 className="font-heading text-title-lg text-primary">Hiring progress</h2>
            <ol aria-label="Progress" className="flex flex-col gap-sm">
              {steps.map(([s, done], i) => (
                <li
                  key={s}
                  aria-current={i === current ? 'step' : undefined}
                  className={cn(
                    'flex items-center gap-sm text-body-md',
                    done ? 'text-on-surface' : 'text-text-secondary',
                    i === current && 'font-semibold text-primary',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'inline-flex size-6 shrink-0 items-center justify-center rounded-full border',
                      done
                        ? 'border-success bg-success-container text-success'
                        : i === current
                          ? 'border-brand-gold bg-gold-container'
                          : 'border-outline',
                    )}
                  >
                    {done && <Check size={14} strokeWidth={2.6} />}
                  </span>
                  {s}
                  <span className="sr-only">{done ? ', done' : i === current ? ', next' : ''}</span>
                </li>
              ))}
            </ol>
            {r.shortlistSharedAt && (
              <dl className="grid grid-cols-2 gap-md border-t border-outline pt-md">
                <div>
                  <dd className="tabular text-stat text-primary">{requested}</dd>
                  <dt className="text-label-sm text-text-secondary">Interviews requested</dt>
                </div>
                <div>
                  <dd className="tabular text-stat text-primary">{bookedN}</dd>
                  <dt className="text-label-sm text-text-secondary">Actually booked</dt>
                </div>
              </dl>
            )}
            <p className="text-label-sm text-text-secondary">
              Interview requests are included in the role fee.
            </p>
          </Card>

          <Card>
            <dl className="flex flex-col divide-y divide-outline">
              {(
                [
                  ['Run by', desk ? desk.fullName : 'A desk recruiter is assigned once payment is confirmed'],
                  ['Due', r.dueAt ? formatDateTimeLong(r.dueAt, zone) : 'Seven days from payment'],
                  ['Fee', `${formatMoney(r.feeMinor, r.feeCurrency as Currency)} plus tax`],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="py-sm first:pt-0 last:pb-0">
                  <dt className="text-label-sm text-text-secondary">{k}</dt>
                  <dd className="text-body-md text-on-surface">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </aside>
      </div>
    </div>
  )
}
