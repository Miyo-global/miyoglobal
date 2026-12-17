import { pageUser } from '@/server/auth/session'
import Link from 'next/link'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { pitchView } from '@/server/serializers/candidate'
import { autoChecks } from '@/server/services/pitch'
import { EmptyState, PageHeader } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { relativeAge, formatDateTime } from '@/lib/dates'
import { cn } from '@/lib/cn'
import { Inbox } from '@/components/icons'
import { PitchReview } from './PitchReview'

export const metadata = { title: 'Pitches' }

export default async function AdminPitches({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const sp = await searchParams
  const t = await now()
  const pitches = await db.pitch.findMany({
    where: { status: 'SUBMITTED' },
    include: { candidate: true },
    orderBy: { submittedAt: 'asc' },
  })
  const last = await db.pitch.findFirst({
    where: { reviewedAt: { not: null } },
    orderBy: { reviewedAt: 'desc' },
  })
  const active = pitches.find((p) => p.id === sp.id) ?? pitches[0]
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Pitch review queue" kicker="Review">
        Check audio, light and that no contact details are spoken before a pitch reaches company decks.{' '}
        <span className="tabular">{pitches.length}</span> waiting · cleared within one working day.
      </PageHeader>
      {pitches.length === 0 || !active ? (
        <EmptyState icon={Inbox}>
          No pitches waiting.
          {last?.reviewedAt
            ? ` Last one reviewed ${relativeAge(t.getTime() - last.reviewedAt.getTime())}.`
            : ''}
        </EmptyState>
      ) : (
        <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(240px,300px)_minmax(0,1fr)]">
          <nav
            aria-label="Pitch queue"
            className="min-w-0 overflow-hidden rounded-xl border border-outline bg-surface-card"
          >
            <p className="flex items-center justify-between border-b border-outline px-lg py-md text-label-sm text-text-secondary">
              <span>
                Queue · <span className="tabular">{pitches.length}</span>
              </span>
              <span>Oldest first</span>
            </p>
            <ul className="divide-y divide-outline">
              {pitches.map((p) => {
                const checks = autoChecks(p)
                const ok = checks.lengthOk && checks.audioOk && checks.faceDetected && !checks.profanity
                const on = p.id === active.id
                const age = t.getTime() - p.submittedAt!.getTime()
                return (
                  <li key={p.id}>
                    <Link
                      href={`/admin/pitches?id=${p.id}`}
                      aria-current={on ? 'true' : undefined}
                      className={cn(
                        'flex flex-col gap-xs border-l-4 px-lg py-md hover:bg-surface',
                        on ? 'border-brand-gold bg-surface' : 'border-transparent',
                      )}
                    >
                      <span className="flex items-start justify-between gap-md">
                        <span className="min-w-0 font-heading text-title-md text-primary">
                          {p.candidate.firstName} {p.candidate.lastName}
                        </span>
                        <span
                          className={cn(
                            'tabular shrink-0 text-label-sm',
                            age > 24 * 36e5
                              ? 'font-semibold text-on-warning-container'
                              : 'text-text-secondary',
                          )}
                        >
                          {relativeAge(age)}
                        </span>
                      </span>
                      <span className="text-body-sm text-text-secondary">
                        {p.candidate.currentTitle} · {p.candidate.city}
                      </span>
                      <span>
                        <StatusChip tone={ok ? 'success' : 'warning'}>
                          {ok ? 'Checks passed' : 'Check needed'}
                        </StatusChip>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
          <PitchReview
            key={active.id}
            id={active.id}
            name={`${active.candidate.firstName} ${active.candidate.lastName}`}
            title={`${active.candidate.currentTitle} · ${active.candidate.city}`}
            submitted={`${formatDateTime(active.submittedAt!)} · ${relativeAge(t.getTime() - active.submittedAt!.getTime())}`}
            pitch={pitchView(active)}
            checks={autoChecks(active)}
            version={active.version}
          />
        </div>
      )}
    </div>
  )
}
