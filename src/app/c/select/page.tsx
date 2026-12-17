import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { permissionsForCandidate } from '@/server/services/select'
import { payRangeFor } from '@/server/services/matching'
import { Card, CompanyMark, EmptyState, PageHeader } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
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
    <div className="flex flex-col">
      <PageHeader title="Introduction requests">
        Companies that asked MIYO to find people for a role. Each request needs two separate answers from you.
      </PageHeader>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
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
                  <CompanyMark text={g.request.company.logoMonogram} size={48} />
                  <div className="min-w-0 flex-1">
                    <h2 className="font-heading text-h2 text-primary">{g.request.role.title}</h2>
                    <p className="mt-xs flex flex-wrap items-center gap-sm text-body-md text-on-surface">
                      {g.request.company.displayName} <TrustBadge tier={g.request.company.trustTier} />
                    </p>
                    <p className="text-body-sm text-text-secondary">
                      {g.request.role.city} · {payRangeFor(g.request.role)}
                    </p>
                    {ended && (
                      <p className="mt-xs">
                        <StatusChip>Search ended</StatusChip>
                      </p>
                    )}
                  </div>
                </div>
                <ol className="mt-lg grid gap-md md:grid-cols-2">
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
                        <li
                          key={x.id}
                          className={cn(
                            'flex flex-col gap-sm rounded-lg border p-lg',
                            state === 'Waiting for you'
                              ? 'border-brand-gold bg-gold-container/40'
                              : 'border-outline bg-surface',
                          )}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-sm">
                            <p className="text-label-sm text-text-secondary">
                              {x.kind === 'SHORTLIST'
                                ? 'Decision 1 · Shortlist'
                                : 'Decision 2 · Contact details'}
                            </p>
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
                          <h3 className="font-heading text-title-md text-primary">
                            {x.kind === 'SHORTLIST'
                              ? `Show me to ${g.request.company.displayName}`
                              : 'Introduce me if they want an interview'}
                          </h3>
                          <div className="text-body-sm text-on-surface">
                            <p className="text-label-sm text-text-secondary">Shares</p>
                            <p>{fields}.</p>
                            {x.kind === 'SHORTLIST' && (
                              <p className="mt-xs text-text-secondary">
                                They see your first name and the first letter of your surname.
                              </p>
                            )}
                          </div>
                          <p className="text-label-sm text-text-secondary empty:hidden">
                            {x.decidedAt &&
                              `Answered ${formatDateTimeLong(x.decidedAt, zone)}${x.source === 'DESK' ? ' on a call with the desk' : ''}. `}
                            {!lapsed && ['PENDING', 'GRANTED'].includes(x.status)
                              ? `${x.status === 'PENDING' ? 'Answer by' : 'Lasts until'} ${formatDate(x.expiresAt, zone)}.`
                              : ''}
                          </p>
                          <div className="mt-auto">
                            <PermissionActions
                              id={x.id}
                              can={
                                x.status === 'GRANTED'
                                  ? 'withdraw'
                                  : x.status === 'PENDING' && !lapsed && !ended
                                    ? 'answer'
                                    : null
                              }
                              needsFirst={x.kind === 'INTRODUCTION' && g.shortlist?.status !== 'GRANTED'}
                              kind={x.kind as 'SHORTLIST' | 'INTRODUCTION'}
                              company={g.request.company.displayName}
                            />
                          </div>
                        </li>
                      )
                    })}
                </ol>
              </Card>
            )
          })}
        </div>
        <aside className="flex flex-col gap-5" aria-label="How introductions work">
          <Card className="flex flex-col gap-md">
            <h2 className="font-heading text-title-lg text-primary">How this works</h2>
            <ol className="flex flex-col gap-md text-body-sm text-on-surface">
              <li>
                <span className="block font-semibold">1. The shortlist</span>
                The company sees your pitch and the desk&apos;s summary, with your first name and initial
                only.
              </li>
              <li>
                <span className="block font-semibold">2. Contact details</span>
                Only if they ask to interview you. A separate yes, and you can say no.
              </li>
              <li>
                <span className="block font-semibold">Change your mind</span>
                Withdraw at any time. The company loses access at once. Unanswered requests expire.
              </li>
            </ol>
          </Card>
          <Card className="flex flex-col gap-sm">
            <h2 className="font-heading text-title-md text-primary">Want to pause everything?</h2>
            <p className="text-body-sm text-text-secondary">
              Pause your profile and you leave every deck and shortlist until you return.
            </p>
            <LinkButton href="/c/profile" variant="secondary" className="self-start">
              Pause your profile
            </LinkButton>
          </Card>
        </aside>
      </div>
    </div>
  )
}
