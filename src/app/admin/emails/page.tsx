import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { EmptyState, PageHeader, RowList } from '@/components/ui/Misc'
import { FilterChip } from '@/components/ui/Table'
import { StatusChip, type Tone } from '@/components/ui/Chips'
import { LinkButton } from '@/components/ui/Button'
import { ActionButton } from '@/components/admin/ActionButton'
import { Mail } from '@/components/icons'
import { deskAllows } from '@/lib/desk-roles'
import { formatDateTime } from '@/lib/dates'

export const metadata = { title: 'Emails' }

type Row = { status: string; attempts: number }
const GROUPS: { key: string; label: string; tone: Tone; test: (r: Row) => boolean }[] = [
  {
    key: 'waiting',
    label: 'Waiting',
    tone: 'warning',
    test: (r) => r.status === 'QUEUED' || r.status === 'SENDING',
  },
  { key: 'sent', label: 'Sent', tone: 'success', test: (r) => r.status === 'SENT' },
  { key: 'failed', label: 'Failed', tone: 'danger', test: (r) => r.status === 'FAILED' },
  { key: 'retried', label: 'Retried', tone: 'info', test: (r) => r.attempts > 1 },
]
const LABEL: Record<string, [string, Tone]> = {
  QUEUED: ['Waiting', 'warning'],
  SENDING: ['Sending', 'warning'],
  SENT: ['Sent', 'success'],
  FAILED: ['Failed', 'danger'],
}

/** Delivery status of every transactional email. Sample people never get email, so the sample desk sees none. */
export default async function Emails({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  const me = await pageUser('ADMIN')
  const canWrite = me.workspace !== 'LIVE' || deskAllows(me.staffRole, 'emails', true)
  const { show } = await searchParams
  const all = await db.emailDelivery.findMany({ orderBy: { createdAt: 'desc' }, take: 200 })
  const group = GROUPS.find((g) => g.key === show)
  const rows = group ? all.filter(group.test) : all
  const failed = all.filter((r) => r.status === 'FAILED').length
  const waiting = all.filter(GROUPS[0].test).length
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader
        title="Emails"
        actions={
          canWrite &&
          waiting + failed > 0 && (
            <ActionButton
              url="/api/admin/emails"
              label="Send everything waiting"
              variant="primary"
              size="md"
              done="Sending attempted."
            />
          )
        }
      >
        Every email MIYO sent to a verified person, with its delivery status. {failed} failed in this list.
        Content is not stored here, only who, what and whether it was accepted.
      </PageHeader>

      <div className="flex flex-wrap items-center gap-sm" role="group" aria-label="Delivery status">
        <FilterChip href="/admin/emails" active={!group}>
          All <span className="tabular ml-xs opacity-75">{all.length}</span>
        </FilterChip>
        {GROUPS.map((g) => (
          <FilterChip key={g.key} href={`/admin/emails?show=${g.key}`} active={group?.key === g.key}>
            {g.label} <span className="tabular ml-xs opacity-75">{all.filter(g.test).length}</span>
          </FilterChip>
        ))}
      </div>

      {rows.length ? (
        <RowList label="Emails">
          {rows.map((r) => {
            const [label, tone] = LABEL[r.status] ?? [r.status, 'neutral' as Tone]
            return (
              <li key={r.id} className="px-lg py-md">
                <div className="grid gap-x-xl gap-y-sm md:grid-cols-[minmax(0,1fr)_170px_120px] md:items-center">
                  <div className="min-w-0">
                    <p className="font-semibold text-on-surface">{r.template}</p>
                    <p className="break-words text-body-sm text-text-secondary">
                      {r.subject || 'No subject stored'} · to <span className="break-all">{r.to}</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-sm">
                    <StatusChip tone={tone}>{label}</StatusChip>
                    {r.attempts > 1 && <StatusChip tone="info">Retried</StatusChip>}
                  </div>
                  <div className="md:text-right">
                    {r.status === 'FAILED' && canWrite && (
                      <ActionButton
                        url="/api/admin/emails"
                        label="Retry"
                        body={{ id: r.id }}
                        done="Retried."
                      />
                    )}
                  </div>
                </div>
                <details className="group mt-sm">
                  <summary className="inline-flex min-h-[36px] cursor-pointer items-center text-label-sm font-semibold text-text-secondary hover:text-primary">
                    Details
                  </summary>
                  <dl className="mt-xs grid gap-x-lg gap-y-xs rounded-lg bg-surface p-md text-body-sm sm:grid-cols-[140px_1fr]">
                    <dt className="text-text-secondary">Created</dt>
                    <dd className="tabular">{formatDateTime(r.createdAt)}</dd>
                    <dt className="text-text-secondary">Sent</dt>
                    <dd className="tabular">{r.sentAt ? formatDateTime(r.sentAt) : 'Not yet'}</dd>
                    <dt className="text-text-secondary">Attempts</dt>
                    <dd className="tabular">{r.attempts}</dd>
                    <dt className="text-text-secondary">Last error</dt>
                    <dd className={r.lastError ? 'break-words text-danger' : ''}>{r.lastError ?? 'None'}</dd>
                  </dl>
                </details>
              </li>
            )
          })}
        </RowList>
      ) : (
        <EmptyState
          icon={Mail}
          action={
            group ? (
              <LinkButton href="/admin/emails" variant="secondary">
                Show all emails
              </LinkButton>
            ) : undefined
          }
        >
          {group
            ? `No ${group.label.toLowerCase()} emails.`
            : 'No emails yet. Sample people never receive email, so the sample desk stays empty.'}
        </EmptyState>
      )}
    </div>
  )
}
