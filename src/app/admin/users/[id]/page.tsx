import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/server/db'
import { PageHeader, Card, DefList } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { ActionButton } from '@/components/admin/ActionButton'
import { formatDate, formatDateTime } from '@/lib/dates'

export const metadata = { title: 'User' }

export default async function UserDetail({ params }: { params: Promise<{ id: string }> }) {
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
  return (
    <div className="space-y-6">
      <PageHeader
        title={u.fullName}
        kicker="User"
        actions={
          <StatusChip tone={u.status === 'ACTIVE' ? 'success' : 'danger'}>
            {u.status.toLowerCase()}
          </StatusChip>
        }
      />
      <Card>
        <DefList
          items={[
            [
              'Email',
              <span key="e" className="font-mono">
                {u.email}
              </span>,
            ],
            ['Role', u.role.toLowerCase()],
            ['Country', u.country],
            ['Onboarding', u.onboardingStep.toLowerCase().replace('_', ' ')],
            ['Joined', formatDate(u.createdAt)],
            ['Company', u.memberships.map((m) => m.company.displayName).join(', ') || '-'],
            [
              'Profile',
              u.candidate
                ? `${u.candidate.currentTitle}, ${u.candidate.city} · ${u.candidate.visibility.toLowerCase()}`
                : '-',
            ],
          ]}
        />
        <div className="mt-4 flex flex-wrap gap-2">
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
      {matches.length > 0 && (
        <Card>
          <h2 className="text-title-md text-on-surface">Matches</h2>
          <ul className="mt-2 space-y-1 text-body-sm">
            {matches.map((m) => (
              <li key={m.id}>
                {m.company.displayName} · {m.role.title} · {m.status.toLowerCase()}
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card>
        <h2 className="text-title-md text-on-surface">Recent activity</h2>
        <ul className="mt-2 space-y-1 text-body-sm">
          {events.map((e) => (
            <li key={e.id}>
              <span className="font-mono text-text-secondary">{formatDateTime(e.createdAt)}</span> · {e.name}
            </li>
          ))}
          {!events.length && <li className="text-on-surface">No activity recorded.</li>}
        </ul>
        <Link href="/admin/users" className="mt-3 inline-block text-body-sm text-primary underline">
          All users
        </Link>
      </Card>
    </div>
  )
}
