import Link from 'next/link'
import { pageUser } from '@/server/auth/session'
import { pilotFigures } from '@/server/services/pilot-payments'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { adminOverview, queueTiles } from '@/server/services/analytics'
import { expireDueRecords } from '@/server/services/matching'
import { deskQueue } from '@/server/services/select'
import { deskAllows } from '@/lib/desk-roles'
import { LinkButton } from '@/components/ui/Button'
import { Banner, Card, EmptyState, PageHeader, Section, Stats } from '@/components/ui/Misc'
import { FilterChip } from '@/components/ui/Table'
import { StatusChip } from '@/components/ui/Chips'
import { ArrowRight, ChevronRight, CircleCheck } from '@/components/icons'
import { formatMoney } from '@/lib/money'
import { formatDateTime, formatDateTimeLong, formatTime, relativeAge } from '@/lib/dates'
import { cn } from '@/lib/cn'

export const metadata = { title: 'Desk' }

type Item = {
  id: string
  queue: string
  what: string
  who: string
  due: Date | null
  owner: string
  href: string
  action: string
}

const IST_MS = 330 * 60_000
/** Midnight at the end of today on the desk's clock (IST). */
function endOfToday(t: Date) {
  const d = new Date(t.getTime() + IST_MS)
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - IST_MS)
}

const REASON: Record<string, string> = {
  SPAM: 'spam',
  FAKE_COMPANY: 'fake company',
  INAPPROPRIATE: 'inappropriate behaviour',
  OTHER: 'other',
}

export default async function AdminHome({
  searchParams,
}: {
  searchParams: Promise<{ show?: string; blocked?: string }>
}) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  const u = await pageUser('ADMIN')
  const sp = await searchParams
  await expireDueRecords()
  const t = await now()
  const live = u.workspace === 'LIVE'
  // Verified staff see only the queues their role opens. The sample desk sees all of them.
  const may = (href: string) =>
    !live || deskAllows(u.staffRole, href.replace(/^\/admin\/?/, '').replace(/\?.*$/, ''), false)
  const tiles = (await queueTiles()).filter((q) => may(q.href))
  const tile = Object.fromEntries(tiles.map((q) => [q.key, q]))
  // How long each queue gives itself, read back from the queue's own deadline for its oldest item.
  const clearMs = (key: string) => {
    const q = tile[key]
    return q && q.dueAt && q.age !== null ? q.dueAt.getTime() - (t.getTime() - q.age) : null
  }
  const dueFrom = (key: string, at: Date | null | undefined) => {
    const ms = clearMs(key)
    return at && ms !== null ? new Date(at.getTime() + ms) : null
  }
  const admins = Object.fromEntries(
    (await db.user.findMany({ where: { role: 'ADMIN' }, select: { id: true, fullName: true } })).map((a) => [
      a.id,
      a.fullName,
    ]),
  )
  const anyone = 'Whoever is on the desk'
  const items: Item[] = []

  if (tile.verification?.n) {
    const cases = await db.verificationCase.findMany({
      where: { status: { in: ['MANUAL_REVIEW', 'INFO_REQUESTED'] } },
      include: { company: true },
    })
    for (const c of cases)
      items.push({
        id: c.id,
        queue: 'Verification',
        what:
          c.status === 'INFO_REQUESTED'
            ? c.ownerResponse
              ? 'Company replied to a request for information'
              : 'Waiting for documents from the company'
            : 'Check registration before roles go live',
        who: c.company.displayName,
        due: dueFrom('verification', c.submittedAt),
        owner: admins[c.reviewerId ?? ''] ?? anyone,
        href: `/admin/verification/${c.id}`,
        action: 'Review evidence',
      })
  }
  if (tile.pitches?.n) {
    const pitches = await db.pitch.findMany({ where: { status: 'SUBMITTED' }, include: { candidate: true } })
    for (const p of pitches)
      items.push({
        id: p.id,
        queue: 'Pitch',
        what: 'Review a pitch before it reaches company decks',
        who: `${p.candidate.firstName} ${p.candidate.lastName}`,
        due: dueFrom('pitches', p.submittedAt ?? p.createdAt),
        owner: anyone,
        href: `/admin/pitches?id=${p.id}`,
        action: 'Review pitch',
      })
  }
  if (tile.assessments?.n) {
    const rows = await db.assessment.findMany({
      where: { status: { in: ['FLAGGED', 'HUMAN_REVIEW'] } },
      include: { candidate: true, skill: true },
    })
    for (const a of rows)
      items.push({
        id: a.id,
        queue: 'Assessment',
        what: `${a.status === 'FLAGGED' ? 'Flagged' : 'Review requested on'} ${
          a.type === 'EXAM' ? `${a.skill?.name ?? 'skill'} exam` : 'AI interview'
        }`,
        who: `${a.candidate.firstName} ${a.candidate.lastName}`,
        due: dueFrom('assessments', a.submittedAt ?? a.createdAt),
        owner: anyone,
        href: `/admin/assessments?id=${a.id}`,
        action: 'Review attempt',
      })
  }
  if (tile.reports?.n) {
    const reports = await db.report.findMany({ where: { status: 'OPEN' } })
    for (const r of reports)
      items.push({
        id: r.id,
        queue: 'Report',
        what: `Report: ${REASON[r.reason] ?? r.reason.toLowerCase()}`,
        who: `About a ${r.targetType.toLowerCase()}`,
        due: dueFrom('reports', r.createdAt),
        owner: anyone,
        href: `/admin/reports?id=${r.id}`,
        action: 'Decide report',
      })
  }
  if (tile.certificates?.n) {
    const certs = await db.certificate.findMany({
      where: { status: 'PENDING' },
      include: { candidate: true },
    })
    for (const c of certs)
      items.push({
        id: c.id,
        queue: 'Certificate',
        what: `Check ${c.name}, ${c.issuer}`,
        who: `${c.candidate.firstName} ${c.candidate.lastName}`,
        due: dueFrom('certificates', c.createdAt),
        owner: anyone,
        href: `/admin/certificates?id=${c.id}`,
        action: 'Check certificate',
      })
  }
  if (tile.payments?.n) {
    if (live) {
      const orders = await db.selectRequest.findMany({
        where: { status: 'AWAITING_PAYMENT', approvedAt: { not: null } },
        include: { company: true, role: true },
      })
      for (const o of orders)
        items.push({
          id: o.id,
          queue: 'Payment',
          what: `Reconcile the bank transfer for ${o.role.title}`,
          who: o.company.displayName,
          due: dueFrom('payments', o.createdAt),
          owner: anyone,
          href: '/admin/payments',
          action: 'Reconcile payment',
        })
    } else {
      const pays = await db.payment.findMany({ where: { status: 'PENDING' }, include: { company: true } })
      for (const p of pays)
        items.push({
          id: p.id,
          queue: 'Payment',
          what: `Sample bank transfer of ${formatMoney(p.totalMinor, p.currency as 'INR' | 'AED')} to match`,
          who: p.company.displayName,
          due: dueFrom('payments', p.createdAt),
          owner: anyone,
          href: '/admin/payments?status=PENDING',
          action: 'Check transfer',
        })
    }
  }
  if (tile.privacy?.n) {
    const reqs = await db.dataRequest.findMany({ where: { status: 'RECEIVED' }, include: { user: true } })
    for (const r of reqs)
      items.push({
        id: r.id,
        queue: 'Privacy',
        what: `Privacy request: ${r.kind.toLowerCase().replace(/_/g, ' ')}`,
        who: r.user.fullName,
        due: dueFrom('privacy', r.createdAt),
        owner: anyone,
        href: '/admin/privacy',
        action: 'Open request',
      })
  }
  // Queues without row detail here (failed emails, join requests) appear as one line each.
  for (const key of ['emails', 'joins'])
    if (tile[key]?.n)
      items.push({
        id: key,
        queue: key === 'emails' ? 'Email' : 'Team',
        what: `${tile[key].n} ${tile[key].label.toLowerCase()}`,
        who: key === 'emails' ? 'Outgoing mail' : 'Company teams',
        due: tile[key].dueAt,
        owner: anyone,
        href: tile[key].href,
        action: 'Open queue',
      })
  // Select: every order still in the desk's hands, including interview follow-ups after delivery.
  if (may('/admin/select')) {
    const { rows } = await deskQueue()
    for (const q of rows) {
      if (['CLOSED', 'CANCELLED', 'AWAITING_PAYMENT'].includes(q.r.status)) continue
      const working = ['SUBMITTED', 'IN_PROGRESS'].includes(q.r.status)
      items.push({
        id: q.r.id,
        queue: 'Select',
        what: q.next.text,
        who: `${q.r.company.displayName} · ${q.r.role.title}`,
        due: working ? q.r.dueAt : null,
        owner: q.r.assignedAdminId ? (admins[q.r.assignedAdminId] ?? 'Desk') : 'Unclaimed',
        href: `/admin/select/${q.r.id}`,
        action: q.r.assignedAdminId ? 'Open assignment' : 'Claim order',
      })
    }
  }

  const end = endOfToday(t)
  const dueToday = (i: Item) => !!i.due && i.due <= end
  items.sort((a, b) => (a.due?.getTime() ?? Infinity) - (b.due?.getTime() ?? Infinity))
  const todayOnly = sp.show === 'today'
  const shown = todayOnly ? items.filter(dueToday) : items
  const late = items.filter((i) => i.due && i.due < t).length
  const today = items.filter(dueToday).length
  const top = items[0]

  const [{ kpis: k }, pilot, events] = await Promise.all([
    adminOverview(),
    live ? pilotFigures() : null,
    may('/admin/audit')
      ? db.auditLog.findMany({ include: { actor: true }, orderBy: { createdAt: 'desc' }, take: 5 })
      : null,
  ])
  const cur = (c: 'INR' | 'AED') => pilot?.currencies.find((x) => x.currency === c)

  return (
    <div className="flex flex-col gap-2xl">
      <PageHeader
        kicker={`Today · ${formatDateTimeLong(t)}`}
        title="Operational command centre"
        actions={
          <div className="flex gap-sm" role="group" aria-label="Filter the work queue">
            <FilterChip href="/admin?show=today" active={todayOnly}>
              Due today
            </FilterChip>
            <FilterChip href="/admin" active={!todayOnly}>
              Show all
            </FilterChip>
          </div>
        }
      >
        {live
          ? 'What needs a decision today, oldest deadline first. Real people and real money.'
          : 'What needs a decision today, oldest deadline first. Sample desk: every payment here is a test, not income.'}
      </PageHeader>

      {sp.blocked === '1' && (
        <Banner tone="warning" title="That part of the desk is not open to your role">
          Ask an operations administrator if you need it.
        </Banner>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
        <Card className="min-w-0 !p-0" testId="action-queue">
          <div className="flex flex-wrap items-end justify-between gap-sm px-5 pb-md pt-5 sm:px-[26px] sm:pt-[26px]">
            <div>
              <h2 className="font-heading text-h2 text-primary">Work queue</h2>
              <p className="mt-xs text-body-sm text-text-secondary">
                {items.length === 0
                  ? 'Nothing waiting.'
                  : `${items.length} open · ${today} due today${late ? ` · ${late} late` : ''}`}
              </p>
            </div>
          </div>
          {shown.length ? (
            <ul className="divide-y divide-outline border-t border-outline" aria-label="Work queue">
              {shown.map((i) => {
                const isLate = !!i.due && i.due < t
                return (
                  <li
                    key={`${i.queue}-${i.id}`}
                    className="flex flex-col gap-sm px-5 py-md sm:flex-row sm:items-center sm:justify-between sm:gap-lg sm:px-[26px]"
                  >
                    <div className="min-w-0">
                      <p className="text-label-sm text-text-secondary">{i.queue}</p>
                      <p className="break-words text-body-md font-semibold text-on-surface">{i.what}</p>
                      <p className="break-words text-body-sm text-text-secondary">{i.who}</p>
                      <p className="mt-xs flex flex-wrap items-center gap-x-md gap-y-xs text-body-sm text-text-secondary">
                        {!i.due ? (
                          <span>No deadline</span>
                        ) : isLate || dueToday(i) ? (
                          <StatusChip tone="warning">
                            {isLate
                              ? `Late since ${formatDateTime(i.due)}`
                              : `Due today ${formatTime(i.due)}`}
                          </StatusChip>
                        ) : (
                          <span className="tabular text-on-surface">Due {formatDateTime(i.due)}</span>
                        )}
                        <span>Owner: {i.owner}</span>
                      </p>
                    </div>
                    <Link
                      href={i.href}
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-xs self-start whitespace-nowrap rounded-[10px] text-label-md font-semibold text-primary hover:text-secondary-navy sm:self-center"
                    >
                      {i.action}
                      <ChevronRight size={16} strokeWidth={2} aria-hidden />
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="border-t border-outline p-5 sm:p-[26px]">
              <EmptyState icon={CircleCheck}>
                {todayOnly && items.length
                  ? `Nothing else is due today. ${items.length} later ${items.length === 1 ? 'item' : 'items'} under Show all.`
                  : 'No work is waiting. New items appear here as they arrive.'}
              </EmptyState>
            </div>
          )}
        </Card>

        <div className="flex min-w-0 flex-col gap-5">
          {top && (
            <section className="rounded-xl bg-primary p-[26px] text-on-primary" aria-labelledby="next-up">
              <p className="text-label-sm text-navy-100">Next up</p>
              <h2 id="next-up" className="mt-xs font-heading text-title-lg text-on-primary">
                {top.what}
              </h2>
              <p className="mt-xs break-words text-body-sm text-navy-100">
                {top.who}
                {top.due ? ` · ${top.due < t ? 'late since' : 'due'} ${formatDateTime(top.due)}` : ''}
              </p>
              <LinkButton href={top.href} variant="accent" className="mt-lg">
                {top.action}
                <ArrowRight aria-hidden />
              </LinkButton>
            </section>
          )}
          <Card>
            <h2 className="font-heading text-title-lg text-primary">Queues</h2>
            <ul className="mt-sm divide-y divide-outline">
              {tiles.map((q) => (
                <li key={q.key}>
                  <Link
                    href={q.href}
                    className="flex min-h-[48px] items-center justify-between gap-md py-sm text-body-sm hover:text-secondary-navy"
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold text-on-surface">{q.label}</span>
                      <span className="block text-text-secondary">
                        {q.n === 0
                          ? 'Clear'
                          : `Oldest ${q.age !== null ? relativeAge(q.age) : 'now'}${q.owner === anyone ? '' : ` · ${q.owner}`}`}
                      </span>
                    </span>
                    <span
                      data-testid={`queue-${q.key}`}
                      className={cn(
                        'tabular inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full px-sm text-label-md font-bold',
                        q.n
                          ? q.dueAt && q.dueAt < t
                            ? 'bg-warning-container text-on-warning-container'
                            : 'bg-surface-container text-primary'
                          : 'bg-success-container text-on-success-container',
                      )}
                    >
                      {q.n}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Section
        title={live ? 'Pilot money' : 'Sample money'}
        description={
          live
            ? 'Received by bank transfer and recorded by the desk, net of refunds. One-time pilot fees, all time.'
            : 'Test payments in the sample workspace this month. They are not revenue and never count as income.'
        }
        actions={
          may('/admin/analytics') && (
            <LinkButton href="/admin/analytics" variant="secondary" size="sm">
              Revenue and analytics
            </LinkButton>
          )
        }
      >
        <Card>
          <Stats
            items={
              live
                ? [
                    { label: 'India, net received', value: formatMoney(cur('INR')?.net ?? 0, 'INR') },
                    { label: 'UAE, net received', value: formatMoney(cur('AED')?.net ?? 0, 'AED') },
                    {
                      label: 'India contribution, costed orders',
                      value: formatMoney(cur('INR')?.contribution ?? 0, 'INR'),
                    },
                    {
                      label: 'UAE contribution, costed orders',
                      value: formatMoney(cur('AED')?.contribution ?? 0, 'AED'),
                    },
                  ]
                : [
                    { label: 'Sample test payments, INR', value: formatMoney(k.revenueInr, 'INR') },
                    { label: 'Sample test payments, AED', value: formatMoney(k.revenueAed, 'AED') },
                  ]
            }
          />
        </Card>
      </Section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
        <Section
          title="Marketplace"
          description={live ? 'India and the UAE.' : 'Sample workspace, India and the UAE.'}
        >
          <Card>
            <dl className="grid grid-cols-2 gap-x-xl gap-y-lg sm:grid-cols-3">
              {(
                [
                  ['Match requests, 7 days', k.req7],
                  ['Acceptance, 7 days', k.acceptance === null ? 'None yet' : `${k.acceptance}%`],
                  ['Published candidates', k.published],
                  ['Verified companies', k.verified],
                  ['Open roles', k.openRoles],
                  ['Hires, 30 days', k.hires30],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="flex min-w-0 flex-col-reverse">
                  <dt className="mt-xs text-label-sm text-text-secondary">{label}</dt>
                  <dd className="tabular text-stat text-primary">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </Section>
        {events && (
          <Section
            title="Recent activity"
            actions={
              <LinkButton href="/admin/audit" variant="ghost" size="sm">
                Audit log
                <ChevronRight aria-hidden />
              </LinkButton>
            }
          >
            {events.length ? (
              <ul className="divide-y divide-outline rounded-xl border border-outline bg-surface-card px-5">
                {events.map((e) => (
                  <li key={e.id} className="flex items-start justify-between gap-md py-md">
                    <div className="min-w-0">
                      <p className="break-words text-body-sm font-semibold text-on-surface">{e.action}</p>
                      <p className="text-body-sm text-text-secondary">by {e.actor.fullName}</p>
                    </div>
                    <span className="tabular shrink-0 text-label-sm text-text-secondary">
                      {formatTime(e.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState>No audit events yet.</EmptyState>
            )}
          </Section>
        )}
      </div>
    </div>
  )
}
