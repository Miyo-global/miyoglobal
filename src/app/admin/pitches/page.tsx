import { pageUser } from '@/server/auth/session'
import Link from 'next/link'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { pitchView } from '@/server/serializers/candidate'
import { autoChecks } from '@/server/services/pitch'
import { EmptyState } from '@/components/ui/Misc'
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
      <header>
        <h1 className="font-headline text-headline-lg text-primary">Pitch review queue</h1>
        <p className="mt-xs text-body-md text-text-secondary">
          Check audio, lighting and that no contact details are spoken before a pitch reaches recruiter decks.{' '}
          <span className="font-mono">{pitches.length}</span> waiting · SLA one working day.
        </p>
      </header>
      {pitches.length === 0 || !active ? (
        <EmptyState icon={Inbox}>
          No pitches waiting.
          {last?.reviewedAt
            ? ` Last one reviewed ${relativeAge(t.getTime() - last.reviewedAt.getTime())}.`
            : ''}
        </EmptyState>
      ) : (
        <div className="grid items-start gap-xl lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <nav
            aria-label="Pitch queue"
            className="overflow-hidden rounded-md border border-outline bg-surface-card"
          >
            <div className="flex items-center justify-between border-b border-outline bg-surface-container px-lg py-md text-label-md text-text-secondary">
              <span>
                Queue (<span className="font-mono">{pitches.length}</span>)
              </span>
              <span>Sorted by oldest</span>
            </div>
            <ul className="divide-y divide-outline">
              {pitches.map((p) => {
                const checks = autoChecks(p)
                const ok = checks.lengthOk && checks.audioOk && checks.faceDetected && !checks.profanity
                const on = p.id === active.id
                return (
                  <li key={p.id}>
                    <Link
                      href={`/admin/pitches?id=${p.id}`}
                      aria-current={on ? 'true' : undefined}
                      className={cn(
                        'flex flex-col gap-xs px-lg py-lg hover:bg-surface',
                        on && 'border-l-4 border-primary bg-info-container/40',
                      )}
                    >
                      <span className="flex items-start justify-between gap-md">
                        <span className="text-title-md font-semibold text-primary">
                          {p.candidate.firstName} {p.candidate.lastName}
                        </span>
                        <span className="shrink-0 font-mono text-mono-sm text-text-secondary">
                          {relativeAge(t.getTime() - p.submittedAt!.getTime())}
                        </span>
                      </span>
                      <span className="text-body-sm text-text-secondary">
                        {p.candidate.currentTitle} · {p.candidate.city}
                      </span>
                      <span className="flex items-center gap-sm">
                        <span
                          className={cn(
                            'rounded-sm px-sm py-[2px] text-label-sm',
                            ok
                              ? 'bg-success-container text-on-success-container'
                              : 'bg-warning-container text-on-warning-container',
                          )}
                        >
                          {ok ? 'Auto checks passed' : 'Check needed'}
                        </span>
                        <span className="font-mono text-mono-sm text-text-secondary">
                          0:{String(p.durationSec ?? 0).padStart(2, '0')}
                        </span>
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
