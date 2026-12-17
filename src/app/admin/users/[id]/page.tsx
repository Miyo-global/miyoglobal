import { pageUser } from '@/server/auth/session'
import Link from 'next/link'
import { ArrowLeft } from '@/components/icons'
import { notFound } from 'next/navigation'
import { db } from '@/server/db'
import { Card, DefList, PageHeader, Section } from '@/components/ui/Misc'
import { Chip, StatusChip } from '@/components/ui/Chips'
import { LinkButton } from '@/components/ui/Button'
import { ActionButton } from '@/components/admin/ActionButton'
import { deskAllows } from '@/lib/desk-roles'
import { formatDate, formatDateTime } from '@/lib/dates'

export const metadata = { title: 'User' }

const words = (s: string) => s.toLowerCase().replace(/_/g, ' ')

export default async function UserDetail({ params }: { params: Promise<{ id: string }> }) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  const me = await pageUser('ADMIN')
  const canWrite = me.workspace !== 'LIVE' || deskAllows(me.staffRole, 'users', true)
  const { id } = await params
  const u = await db.user.findUnique({
    where: { id },
    include: { candidate: true, memberships: { include: { company: true } } },
  })
  if (!u) notFound()
  const [matches, events, audits] = await Promise.all([
    u.candidate
      ? db.match.findMany({
          where: { candidateId: u.candidate.id },
          include: { company: true, role: true },
        })
      : [],
    db.event.findMany({ where: { userId: id }, orderBy: { createdAt: 'desc' }, take: 15 }),
    db.auditLog.findMany({
      where: { targetId: id },
      include: { actor: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
  ])
  const active = u.status === 'ACTIVE'
  return (
    <div className="flex flex-col gap-xl">
      <Link
        href="/admin/users"
        className="inline-flex min-h-[44px] w-fit items-center gap-xs text-label-md text-text-secondary hover:text-primary"
      >
        <ArrowLeft size={16} strokeWidth={1.75} aria-hidden /> Back to user directory
      </Link>
      <div className="-mt-lg">
        <PageHeader
          title={u.fullName}
          actions={
            <>
              <Chip>{u.workspace === 'LIVE' ? 'Verified workspace' : 'Sample workspace'}</Chip>
              <StatusChip tone={active ? 'success' : 'danger'}>
                {active ? 'Account active' : `Account ${u.status.toLowerCase()}`}
              </StatusChip>
            </>
          }
        >
          <span className="break-words">
            USR-{u.id.slice(-4).toUpperCase()} · {u.email} · {u.country} · Joined {formatDate(u.createdAt)}
          </span>
        </PageHeader>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <Section title="Account summary">
              <DefList
                items={[
                  ['Role', u.role === 'ADMIN' ? 'Desk' : u.role[0] + words(u.role).slice(1)],
                  ['Workspace', u.workspace === 'LIVE' ? 'Verified (real person)' : 'Sample (fictional)'],
                  ['Status', active ? 'Active' : words(u.status)],
                  ['Last active', u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Never signed in'],
                  ['Onboarding', u.onboardingStep[0] + words(u.onboardingStep).slice(1)],
                  [
                    'Profile',
                    u.candidate
                      ? `${u.candidate.currentTitle}, ${u.candidate.city} · ${words(u.candidate.visibility)}`
                      : 'No candidate profile',
                  ],
                ]}
              />
            </Section>
          </Card>

          <Card>
            <Section
              title="Workspace"
              description={
                u.candidate ? 'Roles this candidate is matched to.' : 'Companies this person belongs to.'
              }
            >
              {u.memberships.length > 0 && (
                <ul className="divide-y divide-outline">
                  {u.memberships.map((m) => (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-sm py-md">
                      <Link
                        href={`/admin/companies/${m.companyId}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        {m.company.displayName}
                      </Link>
                      <span className="text-body-sm text-text-secondary">
                        {words(m.memberRole)} · {m.hasSeat ? 'seat' : 'no seat'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {matches.length > 0 && (
                <ul className="divide-y divide-outline">
                  {matches.map((m) => (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-sm py-md">
                      <span className="min-w-0">
                        <span className="block font-semibold text-on-surface">{m.role.title}</span>
                        <span className="text-body-sm text-text-secondary">{m.company.displayName}</span>
                      </span>
                      <StatusChip>{m.status[0] + words(m.status).slice(1)}</StatusChip>
                    </li>
                  ))}
                </ul>
              )}
              {!u.memberships.length && !matches.length && (
                <p className="text-body-md text-text-secondary">No company membership or matches.</p>
              )}
            </Section>
          </Card>

          <Card>
            <Section
              title="Audit trail"
              description="Desk actions taken on this account."
              actions={
                audits.length > 0 && (
                  <LinkButton href={`/admin/audit?target=${u.id}`} variant="ghost" size="sm">
                    Open in audit log
                  </LinkButton>
                )
              }
            >
              {audits.length ? (
                <ul className="divide-y divide-outline">
                  {audits.map((a) => (
                    <li key={a.id} className="grid gap-xs py-md sm:grid-cols-[150px_1fr] sm:gap-lg">
                      <span className="tabular text-body-sm text-text-secondary">
                        {formatDateTime(a.createdAt)}
                      </span>
                      <span className="text-body-sm">
                        <span className="font-semibold text-on-surface">{a.action}</span> by{' '}
                        {a.actor.fullName}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-body-md text-text-secondary">No desk action recorded for this account.</p>
              )}
            </Section>
          </Card>

          <Card>
            <Section title="Recent activity">
              {events.length ? (
                <ul className="divide-y divide-outline">
                  {events.map((e) => (
                    <li key={e.id} className="grid gap-xs py-sm sm:grid-cols-[150px_1fr] sm:gap-lg">
                      <span className="tabular text-body-sm text-text-secondary">
                        {formatDateTime(e.createdAt)}
                      </span>
                      <span className="break-words text-body-sm text-on-surface">{e.name}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-body-md text-text-secondary">No activity recorded.</p>
              )}
            </Section>
          </Card>
        </div>

        <Card className="lg:sticky lg:top-5">
          <Section title="Account controls">
            <p className="text-body-sm text-text-secondary">
              The desk cannot sign in as a user. Every status change asks for a reason and is written to the
              audit log.
            </p>
            {canWrite ? (
              <div className="mt-lg flex flex-col gap-md [&>*]:w-full [&_button]:w-full">
                {active ? (
                  <ActionButton
                    url={`/api/admin/users/${u.id}/suspend`}
                    label="Suspend"
                    variant="danger"
                    noteField="reason"
                    noteLabel="Reason"
                    confirmText="They are signed out and cannot sign in until reactivated. Nothing is deleted."
                    done={`${u.fullName} is suspended.`}
                  />
                ) : (
                  <ActionButton
                    url={`/api/admin/users/${u.id}/reactivate`}
                    label="Reactivate"
                    variant="primary"
                    noteField="reason"
                    noteLabel="Reason"
                    done={`${u.fullName} is active again.`}
                  />
                )}
                {u.role !== 'ADMIN' && (
                  <ActionButton
                    url={`/api/admin/users/${u.id}/reset-onboarding`}
                    label="Reset onboarding"
                    done="Onboarding reset."
                  />
                )}
              </div>
            ) : (
              <p className="mt-lg text-body-sm text-on-surface">
                Your desk role can read this account but not change it.
              </p>
            )}
          </Section>
        </Card>
      </div>
    </div>
  )
}
