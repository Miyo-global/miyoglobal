import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { recruiterContext } from '@/server/services/company'
import { CANCELLABLE, EMPTY_BRIEF, shortlistFor, sweepSelect, type Brief } from '@/server/services/select'
import { Card, Banner } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { LinkButton } from '@/components/ui/Button'
import { ArrowLeft } from '@/components/icons'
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

const STEPS = ['Brief approved', 'Searching', 'Shortlist ready', 'Interview booked']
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
  const step = r.status === 'AWAITING_PAYMENT' ? 0 : working ? 1 : booked ? 3 : r.shortlistSharedAt ? 2 : -1
  const [label, tone] = SELECT_STATUS[r.status] ?? SELECT_STATUS.SUBMITTED
  const left = items.filter((i) => i.available && i.decision === 'PENDING').length
  return (
    <div className="flex flex-col gap-xl">
      <Link href="/r/select" className="inline-flex items-center gap-xs text-label-md text-primary">
        <ArrowLeft size={16} strokeWidth={1.75} aria-hidden /> MIYO Select
      </Link>
      <header className="flex flex-wrap items-start justify-between gap-md">
        <div>
          <h1 className="font-headline text-headline-lg-mobile text-primary sm:text-headline-lg">
            {r.role.title}
          </h1>
          <p className="text-body-sm text-text-secondary">
            {r.role.ref} · {formatMoney(r.feeMinor, r.feeCurrency as Currency)} plus tax
            {desk && ` · run by ${desk.fullName}`}
          </p>
        </div>
        <StatusChip tone={late ? 'warning' : tone}>{late ? 'Overdue' : label}</StatusChip>
      </header>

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
      {r.status === 'CLOSED' || r.status === 'CANCELLED' ? (
        <Banner tone="info">
          {OUTCOME[r.outcome ?? ''] ?? 'Closed.'}
          {payment?.status === 'REFUNDED' ? ' The fee was refunded.' : ''}
        </Banner>
      ) : null}

      {step >= 0 && (
        <ol
          className="grid gap-px overflow-hidden rounded border border-outline bg-outline sm:grid-cols-4"
          aria-label="Progress"
        >
          {STEPS.map((s, i) => (
            <li
              key={s}
              aria-current={i === step ? 'step' : undefined}
              className={cn(
                'border-t-[3px] bg-surface-card px-md py-sm text-label-md',
                i <= step ? 'border-brand-gold text-primary' : 'border-outline text-text-secondary',
                i === step && 'font-semibold',
              )}
            >
              {s}
            </li>
          ))}
        </ol>
      )}

      {items.length > 0 && (
        <section aria-labelledby="people" className="flex flex-col gap-xl">
          <div>
            <h2 id="people" className="font-headline text-headline-md text-primary">
              {left
                ? `${left} ${left === 1 ? 'person is' : 'people are'} waiting for your answer`
                : 'Your shortlist'}
            </h2>
            <p className="text-body-sm text-text-secondary">
              Shared {r.shortlistSharedAt && formatDate(r.shortlistSharedAt, zone)}. Everyone here agreed to
              be shown to you for this role. Interview and Pass cost nothing extra.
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
              <Card key={item.id} testId="shortlist-gone" className="bg-surface">
                <p className="text-body-md font-semibold text-on-surface">No longer available</p>
                <p className="text-body-sm text-text-secondary">
                  This person is not available any more, so we removed their details.
                  {owed > 0 && ' The desk is looking for someone else.'}
                </p>
              </Card>
            ),
          )}
          {owed > 0 && items.filter((i) => i.available).length < 3 && (
            <p className="text-body-sm text-text-secondary">{SELECT_REMEDY}</p>
          )}
        </section>
      )}

      {working && stats.scored > 0 && (
        <p className="text-body-md text-on-surface">
          So far the desk has looked at {stats.scored} profiles, contacted {stats.contacted}, and screened{' '}
          {stats.screened}.
        </p>
      )}

      <Card>
        <h2 className="font-title text-title-lg text-primary">
          The brief{r.briefVersion > 1 ? `, version ${r.briefVersion}` : ''}
        </h2>
        <dl className="mt-md grid gap-lg text-body-sm sm:grid-cols-2">
          <div>
            <dt className="text-text-secondary">Must-haves</dt>
            <dd>
              <ul className="list-disc pl-lg">
                {brief.mustHaves.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </dd>
          </div>
          <div>
            <dt className="text-text-secondary">Deal-breakers</dt>
            <dd>{brief.dealBreakers || 'None'}</dd>
          </div>
          <div>
            <dt className="text-text-secondary">Interview times</dt>
            <dd>
              {brief.interviewAvailability.length
                ? `${brief.interviewAvailability.join(', ')} ${zone.label}`
                : 'To be agreed'}
            </dd>
          </div>
          {r.approvedAt && (
            <div>
              <dt className="text-text-secondary">Approved</dt>
              <dd>{formatDateTimeLong(r.approvedAt, zone)}</dd>
            </div>
          )}
        </dl>
        {CANCELLABLE.includes(r.status) && !r.entries.length && ctx.canAdminBilling && (
          <CancelOrder id={r.id} paid={!!r.paymentId} transferPending={transferPending} />
        )}
      </Card>
    </div>
  )
}
