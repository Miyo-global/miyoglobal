import Link from 'next/link'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { EmptyState, PageHeader } from '@/components/ui/Misc'
import { FilterChip, Toolbar } from '@/components/ui/Table'
import { StatusChip, TrustBadge, type Tone } from '@/components/ui/Chips'
import { ChevronRight, Inbox } from '@/components/icons'
import { formatDateTime, relativeAge } from '@/lib/dates'
import { ENTITY_LABEL, FLAG_LABEL } from '@/lib/verification-rules'

export const metadata = { title: 'Verification' }

const FILTERS: [string, string][] = [
  ['MANUAL_REVIEW,INFO_REQUESTED', 'Waiting'],
  ['AUTO_PASSED,APPROVED', 'Approved'],
  ['REJECTED', 'Rejected'],
  ['ALL', 'All'],
]

const STATE: Record<string, [string, Tone]> = {
  PENDING: ['Not started', 'neutral'],
  MANUAL_REVIEW: ['Needs review', 'warning'],
  INFO_REQUESTED: ['Waiting for the company', 'info'],
  AUTO_PASSED: ['Approved', 'success'],
  APPROVED: ['Approved', 'success'],
  REJECTED: ['Rejected', 'danger'],
}

/** A desk case should be looked at within a day of arriving. */
const DAY_MS = 24 * 36e5

export default async function VerificationQueue({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; country?: string }>
}) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const sp = await searchParams
  const status = sp.status ?? 'MANUAL_REVIEW,INFO_REQUESTED'
  const t = await now()
  const rows = await db.verificationCase.findMany({
    where: {
      ...(status === 'ALL' ? {} : { status: { in: status.split(',') } }),
      ...(sp.country ? { company: { country: sp.country } } : {}),
    },
    include: { company: true },
    // Oldest first: the case that has waited longest is the one to open next.
    orderBy: { submittedAt: 'asc' },
  })
  const counts = Object.fromEntries(
    (await db.verificationCase.groupBy({ by: ['status'], _count: true })).map((g) => [g.status, g._count]),
  )
  const countFor = (v: string) =>
    v === 'ALL'
      ? Object.values(counts).reduce((a, b) => a + b, 0)
      : v.split(',').reduce((n, s) => n + (counts[s] ?? 0), 0)
  const admins = Object.fromEntries(
    (await db.user.findMany({ where: { role: 'ADMIN' } })).map((a) => [a.id, a.fullName]),
  )
  const last = await db.verificationCase.findFirst({
    where: { decidedAt: { not: null } },
    orderBy: { decidedAt: 'desc' },
  })
  const href = (s: string, c?: string) => `/admin/verification?status=${s}${c ? `&country=${c}` : ''}`
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Company verification queue" kicker="Review">
        Check India (CIN, GSTIN) and UAE (DED, free zone, MOHRE) registrations before a company can publish
        roles. Oldest case first.
      </PageHeader>
      <Toolbar count={`${rows.length} ${rows.length === 1 ? 'case' : 'cases'}`}>
        {FILTERS.map(([v, l]) => (
          <FilterChip key={v} href={href(v, sp.country)} active={status === v}>
            {l} <span className="tabular ml-xs opacity-80">{countFor(v)}</span>
          </FilterChip>
        ))}
        <span className="mx-xs hidden h-6 w-px bg-outline sm:block" aria-hidden />
        <FilterChip href={href(status, sp.country === 'IN' ? undefined : 'IN')} active={sp.country === 'IN'}>
          India
        </FilterChip>
        <FilterChip href={href(status, sp.country === 'AE' ? undefined : 'AE')} active={sp.country === 'AE'}>
          UAE
        </FilterChip>
      </Toolbar>
      {rows.length ? (
        <ul
          aria-label="Verification cases"
          className="divide-y divide-outline rounded-xl border border-outline bg-surface-card"
        >
          {rows.map((r) => {
            const flags = json<string[]>(r.redFlags, [])
            const age = t.getTime() - r.submittedAt.getTime()
            const waiting = r.status === 'MANUAL_REVIEW' || r.status === 'INFO_REQUESTED'
            const [label, tone] = STATE[r.status] ?? [r.status.toLowerCase(), 'neutral']
            const owner = r.reviewerId ?? r.decidedById
            const action =
              r.status === 'MANUAL_REVIEW'
                ? r.reviewerId
                  ? 'Resume review'
                  : 'Review evidence'
                : r.status === 'INFO_REQUESTED'
                  ? r.ownerResponse
                    ? 'Company replied, resume'
                    : 'Open case'
                  : 'Open case'
            return (
              <li key={r.id}>
                <Link
                  href={`/admin/verification/${r.id}`}
                  className="flex flex-col gap-sm px-5 py-md hover:bg-surface sm:px-[26px] md:flex-row md:items-center md:justify-between md:gap-xl"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-sm gap-y-xs">
                      <span className="font-heading text-title-md text-primary">
                        <span className="sr-only">Open case for </span>
                        {r.company.displayName}
                      </span>
                      <StatusChip tone={tone}>{label}</StatusChip>
                      {r.tierFinal && <TrustBadge tier={r.tierFinal} />}
                    </span>
                    <span className="mt-xs block text-body-sm text-text-secondary">
                      {r.company.country === 'AE' ? 'UAE' : 'India'} ·{' '}
                      {ENTITY_LABEL[r.company.entityType] ?? r.company.entityType} · VER-
                      {r.id.slice(-6).toUpperCase()}
                    </span>
                    <span className="mt-xs flex flex-wrap items-center gap-x-md gap-y-xs text-body-sm text-text-secondary">
                      {waiting && age > DAY_MS ? (
                        <StatusChip tone="warning">Waiting {relativeAge(age)}</StatusChip>
                      ) : (
                        <span className="tabular text-on-surface">Waiting {relativeAge(age)}</span>
                      )}
                      <span>Submitted {formatDateTime(r.submittedAt)}</span>
                      <span>Owner: {owner ? (admins[owner] ?? 'Desk') : 'Unassigned'}</span>
                    </span>
                    {flags.length > 0 && (
                      <span className="mt-sm flex flex-wrap gap-xs">
                        {flags.map((f) => (
                          <span
                            key={f}
                            className="rounded-full bg-warning-container px-[10px] py-[3px] text-label-sm text-on-warning-container"
                          >
                            {FLAG_LABEL[f] ?? f}
                          </span>
                        ))}
                      </span>
                    )}
                  </span>
                  <span className="inline-flex min-h-[44px] shrink-0 items-center gap-xs self-start whitespace-nowrap text-label-md font-semibold text-primary md:self-center">
                    {action}
                    <ChevronRight size={16} strokeWidth={2} aria-hidden />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <EmptyState icon={Inbox}>
          No cases here.
          {last?.decidedAt
            ? ` Last case cleared ${relativeAge(t.getTime() - last.decidedAt.getTime())} by ${admins[last.decidedById ?? ''] ?? 'the desk'}.`
            : ''}
        </EmptyState>
      )}
    </div>
  )
}
