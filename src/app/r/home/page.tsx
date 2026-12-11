import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { recruiterContext } from '@/server/services/company'
import { currentCase } from '@/server/services/verification'
import { expireDueRecords, payRangeFor } from '@/server/services/matching'
import { unlockBalance } from '@/server/services/ledger'
import { EmptyState } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { TrustBadge } from '@/components/ui/Chips'
import { TimerChip } from '@/components/ui/TimerChip'
import { CompanyBanner } from '@/components/recruiter/CompanyBanner'
import { Briefcase } from '@/components/icons'
import { formatDate, formatDateTime, zoneFor } from '@/lib/dates'

export const metadata = { title: 'Home' }

export default async function RecruiterHome() {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  await expireDueRecords()
  const t = await now()
  const c = ctx.company
  const zone = zoneFor(c.country)
  const [vc, unlocks, roles, due, selects] = await Promise.all([
    currentCase(c.id),
    unlockBalance(c.id),
    db.role.findMany({ where: { companyId: c.id, status: 'OPEN' }, orderBy: { ref: 'asc' } }),
    db.match.findMany({
      where: { companyId: c.id, status: 'ACTIVE', companyFirstReplyAt: null },
      include: { candidate: true, role: true },
      orderBy: { companyReplyBy: 'asc' },
    }),
    db.selectRequest.findMany({
      where: { companyId: c.id, status: { notIn: ['CLOSED', 'CANCELLED'] } },
      include: { role: true },
    }),
  ])
  const [drafts, interviews] = await Promise.all([
    db.role.count({ where: { companyId: c.id, status: 'DRAFT' } }),
    db.interview.findMany({
      where: { match: { companyId: c.id }, chosenSlot: { gte: t } },
      include: { match: { include: { candidate: true, role: true } } },
      orderBy: { chosenSlot: 'asc' },
      take: 3,
    }),
  ])
  const verified = c.verificationStatus === 'VERIFIED'
  const nextSelect = selects[0]
  return (
    <div className="flex flex-col gap-2xl">
      <header className="flex flex-wrap items-center justify-between gap-md">
        <div>
          <h1 className="font-headline text-headline-lg-mobile text-primary sm:text-headline-lg">
            Recruiter overview
          </h1>
          <p className="text-body-sm text-text-secondary">
            Time-sensitive replies, active candidate decks, and upcoming interviews.
          </p>
        </div>
        <LinkButton href="/r/roles/new">Post a role</LinkButton>
      </header>

      <CompanyBanner
        status={c.verificationStatus}
        flags={json<string[]>(vc?.redFlags, [])}
        infoRequest={vc?.status === 'INFO_REQUESTED' ? vc.infoRequest : null}
        adminNote={vc?.adminNote}
      />

      <section className="grid grid-cols-1 gap-lg sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Verification status">
          <span className="text-title-md text-primary">
            {verified
              ? 'Verified'
              : c.verificationStatus === 'MANUAL_REVIEW'
                ? 'In manual review'
                : c.verificationStatus === 'REJECTED'
                  ? 'Not approved'
                  : 'Not verified'}
          </span>
          <span className="flex flex-wrap items-center gap-xs">
            <span className={`font-mono text-mono-sm ${verified ? 'text-success' : 'text-warning'}`}>
              {c.reliabilityScore === null ? 'New company' : `${c.reliabilityScore}% Reliability`}
            </span>
            <TrustBadge tier={c.trustTier} />
          </span>
        </Stat>
        <Stat label="Available unlocks">
          <span
            className="font-mono text-headline-md tabular-nums text-primary"
            data-testid="unlocks-remaining"
          >
            {unlocks.total}
          </span>
          <span className="text-label-sm text-text-secondary">
            {ctx.plan?.name ?? 'No'} plan ·{' '}
            {unlocks.planAllowance === -1 ? 'custom' : `${unlocks.planAllowance}/mo`} · resets{' '}
            {formatDate(unlocks.resetsAt, zone)}
          </span>
        </Stat>
        <Stat label="Active roles">
          <span className="font-mono text-headline-md tabular-nums text-primary">{roles.length}</span>
          <span className="text-label-sm text-text-secondary">
            {drafts} draft {drafts === 1 ? 'role' : 'roles'}
          </span>
        </Stat>
        <Stat label="MIYO Select">
          <span className="text-title-md text-primary">
            {selects.length} active {selects.length === 1 ? 'brief' : 'briefs'}
          </span>
          <span className="text-label-sm text-on-gold-container">
            {nextSelect
              ? nextSelect.status === 'SHORTLIST_READY'
                ? 'Shortlist ready'
                : nextSelect.dueAt
                  ? `Due ${formatDate(nextSelect.dueAt, zone)}`
                  : 'Awaiting payment'
              : 'Shortlist of 3 to 5 in 7 days'}
          </span>
        </Stat>
      </section>

      <div className="grid grid-cols-1 gap-xl lg:grid-cols-12">
        <section className="flex flex-col gap-md rounded-md border border-outline bg-surface-card p-xl lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-title-md text-primary">Matches needing a first reply (48h SLA)</h2>
            <Link href="/r/matches" className="text-label-md text-primary underline">
              Open inbox
            </Link>
          </div>
          {due.length ? (
            due.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-md rounded border border-brand-gold bg-surface p-md"
              >
                <div className="min-w-0">
                  <div className="text-label-lg font-semibold text-primary">
                    {m.candidate.firstName} {m.candidate.lastName} · {m.role.title}
                  </div>
                  <div className="text-body-sm text-text-secondary">
                    Reply by {formatDateTime(m.companyReplyBy!, zone)}
                  </div>
                </div>
                <div className="flex items-center gap-sm">
                  <TimerChip
                    deadline={m.companyReplyBy!.toISOString()}
                    serverNow={t.toISOString()}
                    suffix=" left"
                  />
                  <LinkButton href={`/r/matches/${m.id}`} size="sm">
                    Reply now
                  </LinkButton>
                </div>
              </div>
            ))
          ) : (
            <p className="text-body-sm text-text-secondary">
              No replies due. New mutual matches appear here with their 48-hour clock.
            </p>
          )}
        </section>
        <section className="flex flex-col gap-md rounded-md border border-outline bg-surface-card p-xl lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-title-md text-primary">Upcoming interviews</h2>
            <Link href="/r/pipeline" className="text-label-md text-primary underline">
              Pipeline
            </Link>
          </div>
          {interviews.length ? (
            interviews.map((iv) => (
              <Link
                key={iv.id}
                href={`/r/matches/${iv.matchId}`}
                className="flex flex-col gap-xs rounded border border-outline bg-surface p-md hover:bg-surface-container"
              >
                <span className="text-label-lg font-semibold text-primary">
                  {iv.match.candidate.firstName} {iv.match.candidate.lastName} · {iv.match.role.title}
                </span>
                <span className="font-mono text-mono-sm text-text-secondary">
                  {formatDateTime(iv.chosenSlot!, zone)} · {iv.mode.toLowerCase().replace('_', ' ')}
                </span>
              </Link>
            ))
          ) : (
            <p className="text-body-sm text-text-secondary">No interviews booked yet.</p>
          )}
          <div className="flex items-center justify-between gap-md border-t border-outline pt-md">
            <div>
              <div className="text-label-sm text-text-secondary">Match reliability</div>
              <div className="font-mono text-mono-md tabular-nums text-success">
                {c.reliabilityScore === null ? 'New' : `${c.reliabilityScore}%`}
              </div>
            </div>
            <Link href="/r/analytics" className="text-label-md text-primary underline">
              Analytics
            </Link>
          </div>
        </section>
      </div>

      <section className="flex flex-col gap-md rounded-md border border-outline bg-surface-card p-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-title-md text-primary">Open candidate decks</h2>
          <LinkButton href="/r/roles/new" size="sm">
            Create role
          </LinkButton>
        </div>
        {roles.length ? (
          <div className="grid grid-cols-1 gap-md md:grid-cols-2">
            {roles.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-md rounded border border-outline bg-surface p-lg"
              >
                <div className="min-w-0">
                  <Link href={`/r/roles/${r.id}`} className="text-title-md text-primary hover:underline">
                    {r.title}
                  </Link>
                  <div className="font-mono text-body-sm text-text-secondary">
                    {r.ref} · {r.city} · {payRangeFor(r)}
                  </div>
                </div>
                <LinkButton href={`/r/deck/${r.id}`} size="sm" className="shrink-0">
                  Open deck
                </LinkButton>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Briefcase}
            action={
              <LinkButton href={drafts ? '/r/roles?status=DRAFT' : '/r/roles/new'}>
                {drafts ? 'See draft roles' : 'Post a role'}
              </LinkButton>
            }
          >
            {drafts
              ? `You have ${drafts} draft ${drafts === 1 ? 'role' : 'roles'}. Publish one to open its deck.`
              : 'No open roles yet. A role takes about 4 minutes and decides who appears in your deck.'}
          </EmptyState>
        )}
      </section>
    </div>
  )
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-xs rounded-md border border-outline bg-surface-card p-lg">
      <span className="text-label-sm text-text-secondary">{label}</span>
      {children}
    </div>
  )
}
