import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { payRangeFor } from '@/server/services/matching'
import { CompanyMark, EmptyState, RowList } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { PageTop } from '@/components/candidate/PageTop'
import { StatusChip, TrustBadge } from '@/components/ui/Chips'
import { Bookmark } from '@/components/icons'
import { formatDate } from '@/lib/dates'
import { TakeBack } from './TakeBack'

export const metadata = { title: 'Interested' }

export default async function Interested() {
  const u = await pageUser('CANDIDATE')
  const p = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!p) redirect('/onboarding')
  const rows = await db.swipe.findMany({
    where: { side: 'CANDIDATE', candidateId: p.id, action: 'INTERESTED' },
    include: { role: { include: { company: true } } },
    orderBy: { updatedAt: 'desc' },
  })
  const matches = new Map(
    (await db.match.findMany({ where: { candidateId: p.id }, select: { id: true, roleId: true } })).map(
      (m) => [m.roleId, m.id],
    ),
  )
  return (
    <div className="flex flex-col gap-lg">
      <PageTop
        title="Roles you are interested in"
        actions={
          <LinkButton href="/c/roles" variant="secondary" size="sm">
            Back to roles for you
          </LinkButton>
        }
      >
        Companies see that you are interested. Your contact details go only where you said they could.
      </PageTop>
      {rows.length ? (
        <RowList label="Interested roles">
          {rows.map((s) => {
            const open = s.role.status === 'OPEN'
            return (
              <li
                key={s.id}
                className="flex flex-col gap-md px-lg py-lg sm:flex-row sm:items-start sm:px-[26px]"
              >
                <CompanyMark text={s.role.company.logoMonogram} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-sm">
                    <p className="font-semibold text-on-surface">{s.role.company.displayName}</p>
                    <TrustBadge tier={s.role.company.trustTier} />
                    {!open && <StatusChip>No longer open</StatusChip>}
                  </div>
                  <p className="mt-xs font-heading text-title-lg text-primary">{s.role.title}</p>
                  <p className="text-body-sm text-text-secondary">
                    {s.role.city} · <span className="tabular">{payRangeFor(s.role)}</span> · marked{' '}
                    {formatDate(s.updatedAt)}
                  </p>
                  <div className="mt-md flex flex-wrap items-start gap-sm">
                    <StatusChip tone={s.shareConsentAt ? 'warning' : 'neutral'}>
                      {s.shareConsentAt ? 'Details shared if they ask' : 'They must ask first'}
                    </StatusChip>
                    <p className="min-w-0 flex-1 basis-60 text-body-sm text-on-surface">
                      {s.shareConsentAt
                        ? `You agreed to share your contact details with ${s.role.company.displayName} if they ask about this role.`
                        : 'They have to ask before they get your contact details.'}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 sm:self-center">
                  {matches.has(s.roleId) ? (
                    <LinkButton href={`/c/matches/${matches.get(s.roleId)}`} variant="secondary" size="sm">
                      Open the conversation
                    </LinkButton>
                  ) : (
                    <TakeBack roleId={s.roleId} />
                  )}
                </div>
              </li>
            )
          })}
        </RowList>
      ) : (
        <EmptyState
          icon={Bookmark}
          action={
            <LinkButton href="/c/roles" variant="secondary">
              Open roles for you
            </LinkButton>
          }
        >
          No roles marked yet. Swipe right on a role in Roles for you.
        </EmptyState>
      )}
      {rows.some((s) => matches.has(s.roleId)) && (
        <p className="text-body-sm text-text-secondary">
          Once a company has asked, withdraw from the conversation instead.
        </p>
      )}
    </div>
  )
}
