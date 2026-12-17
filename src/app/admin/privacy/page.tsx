import Link from 'next/link'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { Card, EmptyState, PageHeader, RowList, Section } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { ActionButton } from '@/components/admin/ActionButton'
import { Shield } from '@/components/icons'
import { deskAllows } from '@/lib/desk-roles'
import { formatDate } from '@/lib/dates'

export const metadata = { title: 'Privacy requests' }

const DAY = 86_400_000

/** Export and erasure requests from verified people. Sample people are fictional and never appear here. */
export default async function Privacy() {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  const me = await pageUser('ADMIN')
  const canWrite = me.workspace !== 'LIVE' || deskAllows(me.staffRole, 'privacy', true)
  const [rows, t] = await Promise.all([
    db.dataRequest.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { user: { select: { email: true, fullName: true, role: true } } },
    }),
    now(),
  ])
  const open = rows.filter((r) => r.status !== 'COMPLETED').sort((a, b) => +a.createdAt - +b.createdAt)
  const done = rows.filter((r) => r.status === 'COMPLETED')
  const age = (d: Date) => {
    const n = Math.floor((+t - +d) / DAY)
    return n <= 0 ? 'today' : n === 1 ? '1 day ago' : `${n} days ago`
  }

  const row = (r: (typeof rows)[number]) => {
    const erase = r.kind === 'ERASURE'
    const waiting = r.status !== 'COMPLETED'
    return (
      <li
        key={r.id}
        className="grid gap-x-xl gap-y-sm px-lg py-md md:grid-cols-[minmax(0,1fr)_180px_150px] md:items-center"
      >
        <div className="min-w-0">
          <p className="font-semibold text-on-surface">
            {erase ? 'Erase my data' : 'Copy of my data'}
            <span className="font-normal text-text-secondary"> · {r.user.fullName}</span>
          </p>
          <p className="break-all text-body-sm text-text-secondary">{r.user.email}</p>
          <Link
            href={`/admin/users/${r.userId}`}
            className="mt-xs inline-flex min-h-[32px] items-center text-label-sm font-semibold text-primary hover:underline"
          >
            Open account
          </Link>
        </div>
        <div className="text-body-sm">
          <p className="tabular">Received {formatDate(r.createdAt)}</p>
          <p className={waiting ? 'font-semibold text-on-warning-container' : 'text-text-secondary'}>
            {age(r.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-sm md:justify-end">
          {waiting ? (
            canWrite ? (
              <ActionButton
                url={`/api/admin/privacy/${r.id}`}
                label={erase ? 'Erase now' : 'Mark sent'}
                variant={erase ? 'danger' : 'primary'}
                confirmTitle={erase ? 'Erase this person?' : 'Mark the copy as sent?'}
                confirmText={
                  erase
                    ? 'This cannot be undone. Personal details and files are removed now.'
                    : 'Send the exported file to the person from the privacy mailbox first.'
                }
                done="Recorded."
              />
            ) : (
              <StatusChip tone="warning">Waiting</StatusChip>
            )
          ) : (
            <StatusChip tone="success">Done {formatDate(r.completedAt!)}</StatusChip>
          )}
        </div>
      </li>
    )
  }

  const openErase = open.filter((r) => r.kind === 'ERASURE')
  const openCopy = open.filter((r) => r.kind !== 'ERASURE')
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Privacy requests">
        Answer each request within the period the privacy notice states. Oldest waiting requests come first.
      </PageHeader>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
        <div className="flex min-w-0 flex-col gap-xl">
          <Section
            title="Erasure requests"
            description="Irreversible. Personal details are overwritten, stored files are deleted and the sign-in account is removed."
          >
            {openErase.length ? (
              <RowList label="Erasure requests waiting" className="border-danger-border/70">
                {openErase.map(row)}
              </RowList>
            ) : (
              <EmptyState icon={Shield}>No erasure request is waiting.</EmptyState>
            )}
          </Section>
          <Section
            title="Copy requests"
            description="Send the export from the privacy mailbox, then mark it sent."
          >
            {openCopy.length ? (
              <RowList label="Copy requests waiting">{openCopy.map(row)}</RowList>
            ) : (
              <EmptyState icon={Shield}>No copy request is waiting.</EmptyState>
            )}
          </Section>
          {done.length > 0 && (
            <Section title="Completed" description="Most recent first.">
              <RowList label="Completed requests">{done.map(row)}</RowList>
            </Section>
          )}
        </div>

        <div className="flex flex-col gap-5 lg:sticky lg:top-5">
          <Card>
            <h2 className="font-heading text-h3 text-primary">Erasure is not closing an account</h2>
            <dl className="mt-md flex flex-col gap-md text-body-sm">
              <div>
                <dt className="font-semibold text-on-surface">Close an account</dt>
                <dd className="mt-xs text-text-secondary">
                  Suspend the person from their account page. They cannot sign in, nothing is deleted and it
                  can be reversed.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-danger">Erase now</dt>
                <dd className="mt-xs text-text-secondary">
                  Removes personal details, files and the sign-in account for good. It cannot be undone.
                </dd>
              </div>
            </dl>
          </Card>
          <Card>
            <h2 className="font-heading text-h3 text-primary">Records kept after erasure</h2>
            <ul className="mt-md list-disc space-y-xs pl-5 text-body-sm text-text-secondary">
              <li>Invoices and bank receipts</li>
              <li>Audit log entries</li>
            </ul>
            <p className="mt-md text-body-sm text-text-secondary">
              They stay tied to an anonymous record named Erased person.
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}
