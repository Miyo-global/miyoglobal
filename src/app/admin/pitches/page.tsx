import { db } from '@/server/db'
import { now } from '@/server/clock'
import { pitchView } from '@/server/serializers/candidate'
import { autoChecks } from '@/server/services/pitch'
import { PageHeader, EmptyState } from '@/components/ui/Misc'
import { relativeAge, formatDateTime } from '@/lib/dates'
import { Inbox } from '@/components/icons'
import { PitchReview } from './PitchReview'

export const metadata = { title: 'Pitches' }

export default async function AdminPitches() {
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
  return (
    <div>
      <PageHeader title="Pitches to review" kicker="Queue">
        <span className="font-mono">{pitches.length}</span> waiting · SLA one working day
      </PageHeader>
      {pitches.length === 0 ? (
        <EmptyState icon={Inbox}>
          No pitches waiting.
          {last?.reviewedAt
            ? ` Last one reviewed ${relativeAge(t.getTime() - last.reviewedAt.getTime())}.`
            : ''}
        </EmptyState>
      ) : (
        <div className="space-y-6">
          {pitches.map((p) => (
            <PitchReview
              key={p.id}
              id={p.id}
              name={`${p.candidate.firstName} ${p.candidate.lastName}`}
              title={`${p.candidate.currentTitle} · ${p.candidate.city}`}
              submitted={`${formatDateTime(p.submittedAt!)} · ${relativeAge(t.getTime() - p.submittedAt!.getTime())}`}
              pitch={pitchView(p)}
              pullQuote={p.pullQuote}
              checks={autoChecks(p)}
              version={p.version}
            />
          ))}
        </div>
      )}
    </div>
  )
}
