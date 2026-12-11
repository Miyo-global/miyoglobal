import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { recruiterContext } from '@/server/services/company'
import { currentCase } from '@/server/services/verification'
import { expireDueRecords, payRangeFor } from '@/server/services/matching'
import { unlockBalance } from '@/server/services/ledger'
import { Card, PageHeader, EmptyState } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { StatusChip, TrustBadge } from '@/components/ui/Chips'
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
  const drafts = await db.role.count({ where: { companyId: c.id, status: 'DRAFT' } })
  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hello ${u.fullName.split(' ')[0]}`}
        kicker={c.displayName}
        actions={
          <LinkButton href="/r/roles/new" variant="secondary">
            Post a role
          </LinkButton>
        }
      />
      <CompanyBanner
        status={c.verificationStatus}
        flags={json<string[]>(vc?.redFlags, [])}
        infoRequest={vc?.status === 'INFO_REQUESTED' ? vc.infoRequest : null}
        adminNote={vc?.adminNote}
      />

      {due.length > 0 && (
        <Card className="border-brand-gold">
          <p className="text-label-sm tracking-wider uppercase text-text-secondary">Reply due</p>
          <ul className="mt-3 divide-y divide-outline">
            {due.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <Link href={`/r/matches/${m.id}`} className="font-semibold text-primary underline">
                    {m.candidate.firstName} {m.candidate.lastName}
                  </Link>
                  <p className="text-body-sm text-text-secondary">
                    {m.role.title} · reply by {formatDateTime(m.companyReplyBy!, zone)}
                  </p>
                </div>
                <TimerChip
                  deadline={m.companyReplyBy!.toISOString()}
                  serverNow={t.toISOString()}
                  suffix=" left to reply"
                />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <p className="text-label-sm tracking-wider uppercase text-text-secondary">Verification</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusChip
              tone={
                c.verificationStatus === 'VERIFIED'
                  ? 'success'
                  : c.verificationStatus === 'REJECTED'
                    ? 'danger'
                    : 'warning'
              }
            >
              {c.verificationStatus === 'VERIFIED'
                ? 'Verified'
                : c.verificationStatus === 'MANUAL_REVIEW'
                  ? 'In manual review'
                  : c.verificationStatus === 'REJECTED'
                    ? 'Not approved'
                    : 'Not verified'}
            </StatusChip>
            <TrustBadge tier={c.trustTier} />
          </div>
          <p className="mt-2 text-body-sm text-on-surface">
            Reliability{' '}
            <span className="font-mono">
              {c.reliabilityScore === null ? 'New' : `${c.reliabilityScore}%`}
            </span>
          </p>
          <Link
            href={c.verificationStatus === 'VERIFIED' ? '/r/company' : '/r/company/verify'}
            className="mt-2 inline-block text-body-sm text-primary underline"
          >
            {c.verificationStatus === 'VERIFIED' ? 'Company profile' : 'Verify your company'}
          </Link>
        </Card>
        <Card>
          <p className="text-label-sm tracking-wider uppercase text-text-secondary">Unlocks</p>
          <p className="mt-2 font-mono text-mono-lg text-on-surface" data-testid="unlocks-remaining">
            {unlocks.total}
          </p>
          <p className="text-body-sm text-on-surface">
            {unlocks.planLeft} of {unlocks.planAllowance === -1 ? 'custom' : unlocks.planAllowance} plan
            unlocks left · {unlocks.purchased} purchased
          </p>
          <p className="text-body-sm text-text-secondary">Resets {formatDate(unlocks.resetsAt, zone)}</p>
          <Link href="/r/billing" className="mt-2 inline-block text-body-sm text-primary underline">
            Billing
          </Link>
        </Card>
        <Card>
          <p className="text-label-sm tracking-wider uppercase text-text-secondary">MIYO Select</p>
          {selects.length ? (
            <ul className="mt-2 space-y-1 text-body-sm">
              {selects.map((s) => (
                <li key={s.id}>
                  <Link href={`/r/select/${s.id}`} className="text-primary underline">
                    {s.role.title}
                  </Link>{' '}
                  ·{' '}
                  {s.status === 'SHORTLIST_READY'
                    ? 'shortlist ready'
                    : s.dueAt
                      ? `due ${formatDate(s.dueAt, zone)}`
                      : 'awaiting payment'}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-body-sm text-on-surface">
              Let the MIYO desk deliver a shortlist of 3 to 5 in 7 days.
            </p>
          )}
          <Link href="/r/select" className="mt-2 inline-block text-body-sm text-primary underline">
            MIYO Select
          </Link>
        </Card>
      </div>

      <Card>
        <h2 className="font-headline text-headline-md text-primary">Open roles</h2>
        {roles.length ? (
          <ul className="mt-3 divide-y divide-outline">
            {roles.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <Link href={`/r/roles/${r.id}`} className="font-semibold text-on-surface hover:underline">
                    {r.title}
                  </Link>
                  <p className="text-body-sm text-text-secondary">
                    <span className="font-mono">{r.ref}</span> · {r.city} ·{' '}
                    <span className="font-mono">{payRangeFor(r)}</span>
                  </p>
                </div>
                <LinkButton href={`/r/deck/${r.id}`} variant="primary" size="sm">
                  Open deck
                </LinkButton>
              </li>
            ))}
          </ul>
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
      </Card>
    </div>
  )
}
