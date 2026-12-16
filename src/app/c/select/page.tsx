import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { permissionsForCandidate } from '@/server/services/select'
import { payRangeFor } from '@/server/services/matching'
import { Card, CompanyMark, EmptyState } from '@/components/ui/Misc'
import { StatusChip, TrustBadge } from '@/components/ui/Chips'
import { Award } from '@/components/icons'
import { formatDate, formatDateTimeLong, zoneFor } from '@/lib/dates'
import { PermissionActions } from './PermissionActions'

export const metadata = { title: 'Introductions' }

const CLOSED = ['CLOSED', 'CANCELLED']

export default async function Introductions() {
  const u = await pageUser('CANDIDATE')
  const p = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!p) redirect('/onboarding')
  const t = await now()
  const zone = zoneFor(p.country)
  const rows = await permissionsForCandidate(p.id)
  const groups = [...new Set(rows.map((r) => r.requestId))].map((id) => {
    const of = rows.filter((r) => r.requestId === id)
    return {
      id,
      request: of[0].request,
      shortlist: of.find((r) => r.kind === 'SHORTLIST'),
      introduction: of.find((r) => r.kind === 'INTRODUCTION'),
    }
  })
  return (
    <div className="flex flex-col gap-lg">
      <div>
        <h1 className="sr-only">Introductions</h1>
        <p className="max-w-prose text-body-md text-on-surface">
          Our recruiters sometimes want to show you to a company that asked MIYO to find people. They need two
          separate answers from you: one to be on the shortlist, one to share your contact details. Say no to
          either, or change your mind later.
        </p>
      </div>
      {!groups.length && (
        <Card>
          <EmptyState icon={Award}>
            Nobody has asked yet. You will see the company, the role and exactly what would be shared.
          </EmptyState>
        </Card>
      )}
      {groups.map((g) => {
        const ended = CLOSED.includes(g.request.status)
        return (
          <Card key={g.id} testId={`permission-${g.request.role.ref}`}>
            <div className="flex items-start gap-md">
              <CompanyMark text={g.request.company.logoMonogram} />
              <div className="min-w-0 flex-1">
                <h2 className="font-title text-title-lg text-primary">{g.request.role.title}</h2>
                <p className="flex flex-wrap items-center gap-sm text-body-sm text-text-secondary">
                  {g.request.company.displayName} <TrustBadge tier={g.request.company.trustTier} />
                </p>
                <p className="text-body-sm text-text-secondary">
                  {g.request.role.city} · {payRangeFor(g.request.role)}
                  {ended ? ' · this search has ended' : ''}
                </p>
              </div>
            </div>
            <ul className="mt-lg divide-y divide-outline border-t border-outline">
              {[g.shortlist, g.introduction]
                .filter((x): x is NonNullable<typeof x> => !!x)
                .map((x) => {
                  const lapsed = x.expiresAt <= t
                  const state =
                    x.status === 'REVOKED'
                      ? 'You withdrew'
                      : x.status === 'DECLINED'
                        ? 'You said no'
                        : lapsed
                          ? 'Expired'
                          : x.status === 'GRANTED'
                            ? 'You said yes'
                            : 'Waiting for you'
                  const fields = (x.fields as string[]).join(', ')
                  return (
                    <li key={x.id} className="py-lg">
                      <div className="flex flex-wrap items-center justify-between gap-sm">
                        <h3 className="text-label-lg text-on-surface">
                          {x.kind === 'SHORTLIST'
                            ? `Show me to ${g.request.company.displayName}`
                            : 'Introduce me if they want an interview'}
                        </h3>
                        <StatusChip
                          tone={
                            state === 'You said yes'
                              ? 'success'
                              : state === 'Waiting for you'
                                ? 'warning'
                                : 'neutral'
                          }
                        >
                          {state}
                        </StatusChip>
                      </div>
                      <p className="mt-xs text-body-sm text-on-surface">
                        Shares: {fields}.{' '}
                        {x.kind === 'SHORTLIST' &&
                          'They see your first name and the first letter of your surname.'}
                      </p>
                      <p className="mt-xs text-body-sm text-text-secondary">
                        {x.decidedAt &&
                          `Answered ${formatDateTimeLong(x.decidedAt, zone)}${x.source === 'DESK' ? ' on a call with the desk' : ''}. `}
                        {!lapsed && ['PENDING', 'GRANTED'].includes(x.status)
                          ? `${x.status === 'PENDING' ? 'Answer by' : 'Lasts until'} ${formatDate(x.expiresAt, zone)}.`
                          : ''}
                      </p>
                      <PermissionActions
                        id={x.id}
                        can={
                          x.status === 'GRANTED' && !lapsed
                            ? 'withdraw'
                            : x.status === 'PENDING' && !lapsed && !ended
                              ? 'answer'
                              : null
                        }
                        needsFirst={x.kind === 'INTRODUCTION' && g.shortlist?.status !== 'GRANTED'}
                        kind={x.kind as 'SHORTLIST' | 'INTRODUCTION'}
                        company={g.request.company.displayName}
                      />
                    </li>
                  )
                })}
            </ul>
          </Card>
        )
      })}
      <p className="text-body-sm text-text-secondary">
        Want to pause everything?{' '}
        <Link href="/c/profile" className="text-primary underline">
          Pause your profile
        </Link>{' '}
        and you leave every deck and shortlist until you return.
      </p>
    </div>
  )
}
