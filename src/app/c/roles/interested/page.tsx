import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { payRangeFor } from '@/server/services/matching'
import { Card, EmptyState } from '@/components/ui/Misc'
import { TrustBadge } from '@/components/ui/Chips'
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
      <h1 className="sr-only">Roles you are interested in</h1>
      {rows.length ? (
        <ul className="space-y-3">
          {rows.map((s) => (
            <li key={s.id}>
              <Card>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-on-surface">{s.role.company.displayName}</p>
                  <TrustBadge tier={s.role.company.trustTier} />
                </div>
                <p className="mt-1 font-headline text-title-md text-primary">{s.role.title}</p>
                <p className="text-body-sm text-text-secondary">
                  {s.role.city} · <span className="font-mono">{payRangeFor(s.role)}</span> · marked{' '}
                  {formatDate(s.updatedAt)}
                </p>
                <p className="mt-sm text-body-sm text-on-surface">
                  {s.shareConsentAt
                    ? `You agreed to share your contact details with ${s.role.company.displayName} if they ask about this role.`
                    : 'They have to ask before they get your contact details.'}
                </p>
                {matches.has(s.roleId) ? (
                  <p className="mt-md text-body-sm">
                    <Link href={`/c/matches/${matches.get(s.roleId)}`} className="text-primary underline">
                      Open the conversation
                    </Link>{' '}
                    to withdraw from this role.
                  </p>
                ) : (
                  <TakeBack roleId={s.roleId} />
                )}
                {s.role.status !== 'OPEN' && (
                  <p className="mt-1 text-body-sm text-text-secondary">This role is no longer open.</p>
                )}
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <Card>
          <EmptyState icon={Bookmark}>
            No roles marked yet. Swipe right on a role in Roles for you.
          </EmptyState>
        </Card>
      )}
    </div>
  )
}
