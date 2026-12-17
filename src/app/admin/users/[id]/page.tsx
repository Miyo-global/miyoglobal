import { pageUser } from '@/server/auth/session'
import Link from 'next/link'
import { ArrowLeft } from '@/components/icons'
import { notFound } from 'next/navigation'
import { db } from '@/server/db'
import { Card, DefList } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { ActionButton } from '@/components/admin/ActionButton'
import { formatDate, formatDateTime } from '@/lib/dates'

export const metadata = { title: 'User' }

export default async function UserDetail({ params }: { params: Promise<{ id: string }> }) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const { id } = await params
  const u = await db.user.findUnique({
    where: { id },
    include: { candidate: true, memberships: { include: { company: true } } },
  })
  if (!u) notFound()
  const matches = u.candidate
    ? await db.match.findMany({
        where: { candidateId: u.candidate.id },
        include: { company: true, role: true },
      })
    : []
  const events = await db.event.findMany({ where: { userId: id }, orderBy: { createdAt: 'desc' }, take: 15 })
  const h2 = 'font-headline text-title-lg text-primary'
  return (
    <div className="flex flex-col gap-xl">
      <Link
        href="/admin/users"
        className="inline-flex items-center gap-xs text-label-md text-text-secondary hover:text-primary"
      >
        <ArrowLeft size={16} strokeWidth={1.75} aria-hidden /> Back to user directory
      </Link>
      <header className="flex flex-col justify-between gap-md md:flex-row md:items-start">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">{u.fullName}</h1>
          <p className="mt-xs text-body-sm text-text-secondary">
            <span className="font-mono">USR-{u.id.slice(-4).toUpperCase()}</span> · {u.email} · {u.country} ·
            Joined {formatDate(u.createdAt)}
          </p>
        </div>
        <StatusChip tone={u.status === 'ACTIVE' ? 'success' : 'danger'}>
          {u.status === 'ACTIVE' ? 'Account active' : `Account ${u.status.toLowerCase()}`}
        </StatusChip>
      </header>
      <div className="grid items-start gap-xl lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex flex-col gap-xl">
          <Card>
            <h2 className={h2}>Account summary</h2>
            <div className="mt-md">
              <DefList
                items={[
                  [
                    'Email',
                    <span key="e" className="font-mono">
                      {u.email}
                    </span>,
                  ],
                  ['Role', u.role === 'ADMIN' ? 'desk' : u.role.toLowerCase()],
                  ['Country', u.country],
                  ['Onboarding', u.onboardingStep.toLowerCase().replace('_', ' ')],
                  ['Company', u.memberships.map((m) => m.company.displayName).join(', ') || '-'],
                  [
                    'Profile',
                    u.candidate
                      ? `${u.candidate.currentTitle}, ${u.candidate.city} · ${u.candidate.visibility.toLowerCase()}`
                      : '-',
                  ],
                  [
                    'Active matches',
                    <span key="m" className="font-mono">
                      {matches.length}
                    </span>,
                  ],
                ]}
              />
            </div>
          </Card>
          {matches.length > 0 && (
            <Card>
              <h2 className={h2}>Matches</h2>
              <ul className="mt-md flex flex-col divide-y divide-outline text-body-sm">
                {matches.map((m) => (
                  <li key={m.id} className="flex justify-between gap-md py-sm">
                    <span>
                      {m.company.displayName} · {m.role.title}
                    </span>
                    <span className="capitalize text-text-secondary">{m.status.toLowerCase()}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Card>
            <h2 className={h2}>Recent activity</h2>
            <ul className="mt-md flex flex-col gap-xs text-body-sm">
              {events.map((e) => (
                <li key={e.id}>
                  <span className="font-mono text-mono-sm text-text-secondary">
                    {formatDateTime(e.createdAt)}
                  </span>{' '}
                  · {e.name}
                </li>
              ))}
              {!events.length && <li className="text-on-surface">No activity recorded.</li>}
            </ul>
          </Card>
        </div>
        <Card>
          <h2 className={h2}>Account controls</h2>
          <p className="mt-xs text-body-sm text-text-secondary">
            The desk cannot sign in as a user. Every status change asks for a reason and is written to the
            audit log.
          </p>
          <div className="mt-lg flex flex-col gap-md [&>*]:w-full [&_button]:w-full">
            {u.status === 'ACTIVE' ? (
              <ActionButton
                url={`/api/admin/users/${u.id}/suspend`}
                label="Suspend"
                variant="danger"
                noteField="reason"
                noteLabel="Reason"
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
        </Card>
      </div>
    </div>
  )
}
