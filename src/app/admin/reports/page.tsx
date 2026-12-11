import { db } from '@/server/db'
import { PageHeader, Card, EmptyState } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { ActionButton } from '@/components/admin/ActionButton'
import { Flag } from '@/components/icons'
import { formatDateTime } from '@/lib/dates'

export const metadata = { title: 'Reports' }

export default async function Reports() {
  const rows = await db.report.findMany({ orderBy: [{ status: 'desc' }, { createdAt: 'desc' }] })
  const users = Object.fromEntries(
    (await db.user.findMany({ where: { id: { in: rows.map((r) => r.reporterUserId) } } })).map((u) => [
      u.id,
      u.fullName,
    ]),
  )
  const detail = await Promise.all(
    rows.map(async (r) => {
      if (r.targetType === 'COMPANY')
        return (await db.company.findUnique({ where: { id: r.targetId } }))?.displayName ?? 'Unknown company'
      if (r.targetType === 'CANDIDATE') {
        const c = await db.candidateProfile.findUnique({ where: { id: r.targetId } })
        return c ? `${c.firstName} ${c.lastName}` : 'Unknown candidate'
      }
      const m = await db.message.findUnique({ where: { id: r.targetId } })
      return m ? `Message: "${m.body.slice(0, 160)}"` : 'Message removed'
    }),
  )
  return (
    <div>
      <PageHeader title="Reports" kicker="Queue">
        <span className="font-mono">{rows.filter((r) => r.status === 'OPEN').length}</span> open
      </PageHeader>
      {!rows.length ? (
        <Card>
          <EmptyState icon={Flag}>No reports.</EmptyState>
        </Card>
      ) : (
        <ul className="space-y-3">
          {rows.map((r, i) => (
            <li key={r.id}>
              <Card>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusChip tone={r.status === 'OPEN' ? 'warning' : 'neutral'}>
                    {r.status.toLowerCase()}
                  </StatusChip>
                  <span className="text-body-sm text-text-secondary">
                    {r.reason.toLowerCase().replace('_', ' ')} · {r.targetType.toLowerCase()} · by{' '}
                    {users[r.reporterUserId]} · {formatDateTime(r.createdAt)}
                  </span>
                </div>
                <p className="mt-2 font-semibold text-on-surface">{detail[i]}</p>
                {r.details && <p className="mt-1 text-body-md text-on-surface">&ldquo;{r.details}&rdquo;</p>}
                {r.actionNote && (
                  <p className="mt-1 text-body-sm text-text-secondary">Desk note: {r.actionNote}</p>
                )}
                {r.status === 'OPEN' && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <ActionButton
                      url={`/api/admin/reports/${r.id}/action`}
                      label="Dismiss"
                      body={{ action: 'DISMISS' }}
                      noteField="note"
                      done="Report dismissed."
                    />
                    {r.targetType === 'MESSAGE' && (
                      <ActionButton
                        url={`/api/admin/reports/${r.id}/action`}
                        label="Hide message"
                        body={{ action: 'HIDE_MESSAGE' }}
                        noteField="note"
                        done="Message hidden."
                      />
                    )}
                    {r.targetType !== 'CANDIDATE' && (
                      <ActionButton
                        url={`/api/admin/reports/${r.id}/action`}
                        label="Warn company"
                        body={{ action: 'WARN_COMPANY' }}
                        noteField="note"
                        noteLabel="Message to the company"
                        done="Warning sent."
                      />
                    )}
                    <ActionButton
                      url={`/api/admin/reports/${r.id}/action`}
                      label="Suspend user"
                      variant="danger"
                      body={{ action: 'SUSPEND_USER' }}
                      noteField="note"
                      done="User suspended."
                    />
                    {r.targetType !== 'CANDIDATE' && (
                      <ActionButton
                        url={`/api/admin/reports/${r.id}/action`}
                        label="Revoke company verification"
                        variant="danger"
                        body={{ action: 'REVOKE_COMPANY' }}
                        noteField="note"
                        done="Verification revoked."
                      />
                    )}
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
