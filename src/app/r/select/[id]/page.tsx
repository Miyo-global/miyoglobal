import { notFound, redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { recruiterContext } from '@/server/services/company'
import { sweepSelect } from '@/server/services/select'
import { loadCandidate, toCandidateView } from '@/server/serializers/candidate'
import { PageHeader, Card, Banner } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { LinkButton } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { formatDate, zoneFor } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { SELECT_STATUS } from '@/lib/select-status'
import type { Currency } from '@/lib/types'
import type { Brief } from '@/server/services/select'
import { ShortlistCard } from './ShortlistCard'

export const metadata = { title: 'MIYO Select' }

const STEPS = [
  'Brief received',
  'Search running',
  'Candidates contacted',
  'Shortlist ready',
  'Interviews booked',
]

export default async function SelectDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  await sweepSelect()
  const r = await db.selectRequest.findFirst({
    where: { id, companyId: ctx.company.id },
    include: { role: true, entries: { orderBy: { rank: 'asc' } } },
  })
  if (!r) notFound()
  const t = await now()
  const zone = zoneFor(ctx.company.country)
  const desk = r.assignedAdminId ? await db.user.findUnique({ where: { id: r.assignedAdminId } }) : null
  const stats = json<{ scored: number; contacted: number; interested: number; screened: number }>(r.stats, {
    scored: 0,
    contacted: 0,
    interested: 0,
    screened: 0,
  })
  const brief = json<Brief>(r.brief, {
    mustHaves: [],
    dealBreakers: '',
    idealBackground: '',
    interviewAvailability: [],
    hiringManagerNotes: '',
  })
  const step =
    r.status === 'AWAITING_PAYMENT'
      ? -1
      : r.status === 'SUBMITTED'
        ? 0
        : r.status === 'IN_PROGRESS'
          ? stats.contacted > 0
            ? 2
            : 1
          : r.entries.some((e) => e.decision === 'INTERVIEW')
            ? 4
            : 3
  const [label, tone] = SELECT_STATUS[r.status] ?? SELECT_STATUS.SUBMITTED
  const ready = r.status === 'SHORTLIST_READY' || (r.status === 'CLOSED' && r.shortlistSharedAt)
  const cards = ready
    ? await Promise.all(
        r.entries.map(async (e) => {
          const c = (await loadCandidate(e.candidateId))!
          const v = toCandidateView(c, { revealed: false, at: t })
          return { e, v: { ...v, displayName: `${c.firstName} ${c.lastName}` } }
        }),
      )
    : []
  return (
    <div className="space-y-6">
      <PageHeader
        title={r.role.title}
        kicker="MIYO Select"
        actions={<StatusChip tone={tone}>{label}</StatusChip>}
      >
        <span className="font-mono">{r.role.ref}</span> · fee{' '}
        {formatMoney(r.feeMinor, r.feeCurrency as Currency)} + tax
        {r.dueAt ? ` · shortlist due ${formatDate(r.dueAt, zone)}` : ''}
      </PageHeader>
      {r.status === 'AWAITING_PAYMENT' && (
        <Banner
          tone="warning"
          action={
            <LinkButton href={`/r/select?role=${r.roleId}`} variant="accent" size="sm">
              Pay to start
            </LinkButton>
          }
        >
          Pay {formatMoney(r.feeMinor, r.feeCurrency as Currency)} + tax to start. The desk begins as soon as
          the payment lands.
        </Banner>
      )}
      {['SUBMITTED', 'IN_PROGRESS'].includes(r.status) && r.dueAt && (
        <Banner tone="info">
          {desk
            ? `${desk.fullName} from the MIYO desk is running this search. Shortlist due ${formatDate(r.dueAt, zone)}. We'll notify you.`
            : `The MIYO desk will call you by tomorrow 13:00 ${zone.label}. Shortlist due ${formatDate(r.dueAt, zone)}. We'll notify you.`}
        </Banner>
      )}
      <ol
        className="grid gap-sm rounded-md border border-outline bg-surface-card p-md sm:grid-cols-5"
        aria-label="Progress"
      >
        {STEPS.map((s, i) => (
          <li
            key={s}
            aria-current={i === step ? 'step' : undefined}
            className={cn(
              'rounded px-sm py-xs text-center text-label-sm',
              i < step
                ? 'text-success'
                : i === step
                  ? 'bg-gold-container font-semibold text-on-gold-container'
                  : 'text-text-secondary',
            )}
          >
            {i + 1}. {s}
          </li>
        ))}
      </ol>
      <dl className="grid grid-cols-2 gap-md sm:grid-cols-4">
        {(
          [
            ['Scored', stats.scored],
            ['Contacted', stats.contacted],
            ['Interested', stats.interested],
            ['Screened', stats.screened],
          ] as const
        ).map(([k, n]) => (
          <div key={k} className="rounded-md border border-outline bg-surface-card p-3">
            <dt className="text-body-sm text-text-secondary">{k}</dt>
            <dd className="font-mono text-headline-md text-on-surface">{n}</dd>
          </div>
        ))}
      </dl>
      {ready && (
        <section className="space-y-4">
          <div className="rounded-md border border-brand-gold bg-gold-container p-4">
            <p className="text-label-sm tracking-wider uppercase text-on-surface">
              MIYO SELECT · Shortlist for {r.role.title}
            </p>
            <p className="text-body-sm text-on-surface">
              Delivered {r.shortlistSharedAt ? formatDate(r.shortlistSharedAt, zone) : ''} by{' '}
              {desk?.fullName ?? 'the MIYO desk'}. Every candidate below has confirmed interest.
            </p>
          </div>
          {cards.map(({ e, v }) => (
            <ShortlistCard
              key={e.id}
              entry={{
                id: e.id,
                rank: e.rank,
                score: e.score,
                whyPicked: e.whyPicked,
                strengths: json<string[]>(e.strengths, []),
                worthAsking: json<string[]>(e.worthAsking, []),
                decision: e.decision,
                passReason: e.passReason,
                matchId: e.matchId,
              }}
              v={v}
              watermark={`Viewed by ${ctx.company.displayName} · ${formatDate(t, zone)}`}
              closed={r.status === 'CLOSED'}
            />
          ))}
        </section>
      )}
      <Card>
        <h2 className="text-title-md text-on-surface">Brief</h2>
        <dl className="mt-2 grid gap-3 text-body-sm sm:grid-cols-2">
          <div>
            <dt className="text-text-secondary">Must-haves</dt>
            <dd>
              <ul className="list-disc pl-5">
                {brief.mustHaves.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </dd>
          </div>
          <div>
            <dt className="text-text-secondary">Deal-breakers</dt>
            <dd>{brief.dealBreakers || 'None'}</dd>
            <dt className="mt-2 text-text-secondary">Ideal background</dt>
            <dd>{brief.idealBackground || 'Not given'}</dd>
            <dt className="mt-2 text-text-secondary">Interview availability</dt>
            <dd className="font-mono">{brief.interviewAvailability.join(', ') || 'Not given'}</dd>
          </div>
        </dl>
      </Card>
    </div>
  )
}
