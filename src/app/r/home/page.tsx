import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { recruiterContext } from '@/server/services/company'
import { currentCase } from '@/server/services/verification'
import { expireDueRecords, payRangeFor } from '@/server/services/matching'
import { unlockBalance } from '@/server/services/ledger'
import { Card, EmptyState, PageHeader, RowList, Section, Stats } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { StatusChip } from '@/components/ui/Chips'
import { TimerChip } from '@/components/ui/TimerChip'
import { CompanyBanner } from '@/components/recruiter/CompanyBanner'
import {
  Award,
  Briefcase,
  CalendarCheck,
  Check,
  ChevronRight,
  MessageSquare,
  ShieldCheck,
  type LucideIcon,
} from '@/components/icons'
import { formatDate, formatDateTime, zoneFor } from '@/lib/dates'
import { SELECT_STATUS } from '@/lib/select-status'
import { cn } from '@/lib/cn'

export const metadata = { title: 'Home' }

const MODE: Record<string, string> = { ONSITE: 'Onsite', HYBRID: 'Hybrid', REMOTE: 'Remote' }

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
      orderBy: { createdAt: 'asc' },
    }),
  ])
  const [drafts, interviews, shortlisted] = await Promise.all([
    db.role.count({ where: { companyId: c.id, status: 'DRAFT' } }),
    db.interview.findMany({
      where: { match: { companyId: c.id }, chosenSlot: { gte: t } },
      include: { match: { include: { candidate: true, role: true } } },
      orderBy: { chosenSlot: 'asc' },
      take: 3,
    }),
    db.swipe.groupBy({
      by: ['roleId'],
      where: { side: 'COMPANY', action: 'SHORTLIST', role: { companyId: c.id, status: 'OPEN' } },
      _count: { _all: true },
    }),
  ])
  const verified = c.verificationStatus === 'VERIFIED'
  const infoRequested = vc?.status === 'INFO_REQUESTED'
  const anySelect = await db.selectRequest.count({ where: { companyId: c.id } })
  const isNew = !verified || (roles.length === 0 && drafts === 0 && anySelect === 0)
  const shortlistFor = (id: string) => shortlisted.find((s) => s.roleId === id)?._count._all ?? 0

  const selectNeeds = selects.filter((s) => ['SHORTLIST_READY', 'AWAITING_PAYMENT'].includes(s.status))
  const selectRunning = selects.filter((s) => !['SHORTLIST_READY', 'AWAITING_PAYMENT'].includes(s.status))
  const attention = due.length + selectNeeds.length + interviews.length + selectRunning.length

  return (
    <div className="flex flex-col gap-xl">
      <PageHeader
        title="Overview"
        kicker={c.displayName}
        actions={
          <LinkButton href="/r/roles/new" variant="secondary">
            Post a role
          </LinkButton>
        }
      >
        Replies due within 48 hours come first, then your Select briefs and active roles.
      </PageHeader>

      <CompanyBanner
        status={c.verificationStatus}
        flags={json<string[]>(vc?.redFlags, [])}
        infoRequest={infoRequested ? vc.infoRequest : null}
        adminNote={vc?.adminNote}
      />

      <div className="grid gap-xl lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
        <div className="flex min-w-0 flex-col gap-2xl">
          <Section
            title="Needs your attention"
            description={
              due.length
                ? `${due.length} ${due.length === 1 ? 'match needs' : 'matches need'} a first reply within 48 hours.`
                : 'First replies (48h SLA), Select briefs and interviews.'
            }
            actions={
              <LinkButton href="/r/matches" variant="ghost" size="sm">
                All matches <ChevronRight aria-hidden />
              </LinkButton>
            }
          >
            {attention ? (
              <RowList label="Needs your attention">
                {due.map((m) => (
                  <Row
                    key={m.id}
                    icon={MessageSquare}
                    urgent
                    title={`${m.candidate.firstName} ${m.candidate.lastName}`}
                    detail={`${m.role.title} · reply by ${formatDateTime(m.companyReplyBy!, zone)}`}
                    meta={
                      <TimerChip
                        deadline={m.companyReplyBy!.toISOString()}
                        serverNow={t.toISOString()}
                        suffix=" left"
                      />
                    }
                    action={
                      <LinkButton href={`/r/matches/${m.id}`} size="sm">
                        Reply now
                      </LinkButton>
                    }
                  />
                ))}
                {selectNeeds.map((s) => (
                  <Row
                    key={s.id}
                    icon={Award}
                    title={`MIYO Select · ${s.role.title}`}
                    detail={
                      s.status === 'SHORTLIST_READY'
                        ? 'Your shortlist is ready. Choose whom to interview.'
                        : 'Waiting for payment before the search starts.'
                    }
                    meta={
                      <StatusChip tone={SELECT_STATUS[s.status][1]}>{SELECT_STATUS[s.status][0]}</StatusChip>
                    }
                    action={
                      <LinkButton href={`/r/select/${s.id}`} size="sm" variant="secondary">
                        {s.status === 'SHORTLIST_READY' ? 'Review shortlist' : 'Open brief'}
                      </LinkButton>
                    }
                  />
                ))}
                {interviews.map((iv) => (
                  <Row
                    key={iv.id}
                    icon={CalendarCheck}
                    title={`${iv.match.candidate.firstName} ${iv.match.candidate.lastName}`}
                    detail={`Interview · ${iv.match.role.title}`}
                    meta={
                      <span className="tabular text-label-sm text-text-secondary">
                        {formatDateTime(iv.chosenSlot!, zone)} · {iv.mode.toLowerCase().replace('_', ' ')}
                      </span>
                    }
                    action={
                      <LinkButton href={`/r/matches/${iv.matchId}`} size="sm" variant="secondary">
                        Open thread
                      </LinkButton>
                    }
                  />
                ))}
                {selectRunning.map((s) => (
                  <Row
                    key={s.id}
                    icon={Award}
                    title={`MIYO Select · ${s.role.title}`}
                    detail={
                      s.dueAt
                        ? `Shortlist due ${formatDate(s.dueAt, zone)}. Nothing needed from you yet.`
                        : 'The desk is reviewing your brief.'
                    }
                    meta={
                      <StatusChip tone={SELECT_STATUS[s.status][1]}>{SELECT_STATUS[s.status][0]}</StatusChip>
                    }
                    action={
                      <LinkButton href={`/r/select/${s.id}`} size="sm" variant="ghost">
                        View brief
                      </LinkButton>
                    }
                  />
                ))}
              </RowList>
            ) : (
              <p className="rounded-xl border border-outline bg-surface-card px-xl py-lg text-body-md text-text-secondary">
                Nothing is waiting on you. New mutual matches appear here with their 48-hour clock.
              </p>
            )}
          </Section>

          <Section
            title="Active roles"
            description={
              drafts
                ? `${roles.length} in candidate decks · ${drafts} ${drafts === 1 ? 'draft' : 'drafts'} not published`
                : `${roles.length} in candidate decks`
            }
            actions={
              drafts ? (
                <LinkButton href="/r/roles?status=DRAFT" variant="ghost" size="sm">
                  Resume {drafts === 1 ? 'draft' : 'drafts'} <ChevronRight aria-hidden />
                </LinkButton>
              ) : (
                <LinkButton href="/r/roles" variant="ghost" size="sm">
                  All roles <ChevronRight aria-hidden />
                </LinkButton>
              )
            }
          >
            {roles.length ? (
              <RowList label="Active roles">
                {roles.map((r) => (
                  <Row
                    key={r.id}
                    icon={Briefcase}
                    title={r.title}
                    href={`/r/roles/${r.id}`}
                    detail={
                      <>
                        {r.ref} · {r.city} · {MODE[r.workMode] ?? r.workMode} ·{' '}
                        <span className="whitespace-nowrap">{payRangeFor(r)}</span>
                      </>
                    }
                    meta={
                      <span className="tabular text-label-sm text-text-secondary">
                        {shortlistFor(r.id)} shortlisted
                      </span>
                    }
                    action={
                      <LinkButton href={`/r/deck/${r.id}`} size="sm">
                        Open deck
                      </LinkButton>
                    }
                  />
                ))}
              </RowList>
            ) : (
              <EmptyState
                icon={Briefcase}
                action={
                  !isNew && (
                    <LinkButton href={drafts ? '/r/roles?status=DRAFT' : '/r/roles/new'} variant="secondary">
                      {drafts ? 'See draft roles' : 'Post a role'}
                    </LinkButton>
                  )
                }
              >
                {drafts
                  ? `You have ${drafts} draft ${drafts === 1 ? 'role' : 'roles'}. Publish one to open its deck.`
                  : 'No open roles yet. A role takes about 4 minutes and decides who appears in your deck.'}
              </EmptyState>
            )}
          </Section>
        </div>

        <aside
          className={cn('flex min-w-0 flex-col gap-lg', isNew && 'order-first lg:order-none')}
          aria-label="Next steps"
        >
          {isNew ? (
            <SetupPanel
              status={c.verificationStatus}
              infoRequested={infoRequested}
              hasSelect={anySelect > 0}
              drafts={drafts}
              openRoles={roles.length}
            />
          ) : (
            <Card>
              <h2 className="font-heading text-h3 text-primary">MIYO Select</h2>
              <p className="mt-xs text-body-sm text-text-secondary">
                Tell us about one role. Our recruiters screen candidates and share 3 to 5 who want to
                interview, within seven days of an approved brief and confirmed payment.
              </p>
              {selects.length > 0 && (
                <ul className="mt-md divide-y divide-outline border-y border-outline">
                  {selects.map((s) => (
                    <li key={s.id} className="flex flex-wrap items-center justify-between gap-sm py-sm">
                      <span className="min-w-0 text-label-md text-primary">{s.role.title}</span>
                      <StatusChip tone={SELECT_STATUS[s.status][1]}>{SELECT_STATUS[s.status][0]}</StatusChip>
                    </li>
                  ))}
                </ul>
              )}
              <LinkButton href="/r/select" variant="secondary" full className="mt-lg">
                {selects.length ? 'Start another brief' : 'Start a Select brief'}
              </LinkButton>
            </Card>
          )}
        </aside>
      </div>

      <Card as="section">
        <h2 className="sr-only">Summary</h2>
        <Stats
          items={[
            { label: 'Unlocks available', value: unlocks.total, testId: 'unlocks-remaining' },
            { label: 'Active roles', value: roles.length },
            { label: 'Select briefs in progress', value: selects.length },
            {
              label: 'Replies on time (90 days)',
              value: c.reliabilityScore === null ? 'New' : `${c.reliabilityScore}%`,
            },
          ]}
        />
        <p className="mt-lg border-t border-outline pt-md text-label-sm text-text-secondary">
          {ctx.plan?.name ?? 'No'} plan ·{' '}
          {unlocks.planAllowance === -1 ? 'custom allowance' : `${unlocks.planAllowance} unlocks a month`} ·
          resets {formatDate(unlocks.resetsAt, zone)}
        </p>
      </Card>
    </div>
  )
}

function Row({
  icon: Icon,
  title,
  detail,
  meta,
  action,
  href,
  urgent,
}: {
  icon: LucideIcon
  title: string
  detail: React.ReactNode
  meta?: React.ReactNode
  action?: React.ReactNode
  href?: string
  urgent?: boolean
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-lg gap-y-sm px-lg py-md sm:px-xl">
      <span
        className={cn(
          'hidden size-10 shrink-0 place-items-center rounded-[12px] sm:grid',
          urgent ? 'bg-gold-container text-on-gold-container' : 'bg-surface-container text-text-secondary',
        )}
        aria-hidden
      >
        <Icon size={19} strokeWidth={1.8} />
      </span>
      <div className="min-w-0 flex-1 basis-[200px]">
        {href ? (
          <Link href={href} className="text-label-lg text-primary hover:underline">
            {title}
          </Link>
        ) : (
          <p className="text-label-lg text-primary">{title}</p>
        )}
        <p className="mt-[2px] text-body-sm text-text-secondary">{detail}</p>
      </div>
      {(meta || action) && (
        <div className="flex flex-wrap items-center gap-md">
          {meta}
          {action}
        </div>
      )}
    </li>
  )
}

function SetupPanel({
  status,
  infoRequested,
  hasSelect,
  drafts,
  openRoles,
}: {
  status: string
  infoRequested: boolean
  hasSelect: boolean
  drafts: number
  openRoles: number
}) {
  const verified = status === 'VERIFIED'
  const verifyFirst = infoRequested || status === 'UNVERIFIED' || status === 'PENDING'
  const verifyText = verified
    ? 'Done. Your badge shows on every role.'
    : infoRequested
      ? 'The MIYO desk asked for more information. Reply so the review can finish.'
      : status === 'MANUAL_REVIEW'
        ? 'A MIYO reviewer is checking your registration. Expect an answer within one working day.'
        : status === 'REJECTED'
          ? 'Not approved. Write to beta@miyoglobal.com if you think this is wrong.'
          : status === 'REVOKED' || status === 'SUSPENDED'
            ? 'Suspended by MIYO. Write to beta@miyoglobal.com.'
            : 'About 5 minutes. Needed before you publish roles or request matches.'
  return (
    <section className="rounded-xl bg-primary p-5 text-on-primary sm:p-[26px]" aria-labelledby="setup-title">
      <h2 id="setup-title" className="font-heading text-h3 text-on-primary">
        Get your company ready to hire
      </h2>
      <ol className="mt-lg flex flex-col gap-lg">
        <Step n={1} done={verified} title="Verify your company">
          <p className="text-body-sm text-navy-100">{verifyText}</p>
          {!verified && (
            <LinkButton
              href="/r/company/verify"
              size="sm"
              variant={verifyFirst ? 'accent' : 'secondary'}
              className="mt-sm"
            >
              <ShieldCheck aria-hidden />
              {infoRequested ? 'Reply to the desk' : verifyFirst ? 'Verify company' : 'View checks'}
            </LinkButton>
          )}
        </Step>
        <Step n={2} done={hasSelect} title="Start your first Select brief">
          <p className="text-body-sm text-navy-100">
            Describe one role. We screen candidates and introduce 3 to 5 who want to interview.
          </p>
          {!hasSelect && (
            <LinkButton
              href="/r/select"
              size="sm"
              variant={verifyFirst ? 'secondary' : 'accent'}
              className="mt-sm"
            >
              Start a Select brief
            </LinkButton>
          )}
        </Step>
        <Step n={3} done={openRoles > 0} title="Or review candidates yourself">
          <p className="text-body-sm text-navy-100">
            {drafts
              ? `You have ${drafts} draft ${drafts === 1 ? 'role' : 'roles'}. Publish one to open its deck.`
              : 'Post a role and swipe through its candidate deck.'}
          </p>
          {openRoles === 0 && (
            <LinkButton
              href={drafts ? '/r/roles?status=DRAFT' : '/r/roles/new'}
              size="sm"
              variant="secondary"
              className="mt-sm"
            >
              {drafts ? 'Resume draft' : 'Post a role'}
            </LinkButton>
          )}
        </Step>
      </ol>
    </section>
  )
}

function Step({
  n,
  done,
  title,
  children,
}: {
  n: number
  done: boolean
  title: string
  children: React.ReactNode
}) {
  return (
    <li className="flex gap-md">
      <span
        className={cn(
          'tabular grid size-7 shrink-0 place-items-center rounded-full text-label-md',
          done ? 'bg-brand-gold text-on-brand-gold' : 'border border-navy-100/50 text-on-primary',
        )}
        aria-hidden
      >
        {done ? <Check size={15} strokeWidth={2.4} /> : n}
      </span>
      <div className="min-w-0">
        <p className="text-label-lg text-on-primary">
          {title}
          <span className="sr-only">{done ? ' (done)' : ''}</span>
        </p>
        {children}
      </div>
    </li>
  )
}
