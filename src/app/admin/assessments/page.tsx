import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { scoreView } from '@/server/serializers/candidate'
import { storage } from '@/server/adapters/storage'
import { PageHeader, EmptyState, Card } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { ScoreCard } from '@/components/domain/ScoreCard'
import { ClipboardList } from '@/components/icons'
import { formatDateTime, relativeAge } from '@/lib/dates'
import { AssessmentReview } from './AssessmentReview'

export const metadata = { title: 'Assessments' }

export default async function AdminAssessments() {
  const t = await now()
  const rows = await db.assessment.findMany({
    where: { status: { in: ['FLAGGED', 'HUMAN_REVIEW', 'SUBMITTED'] } },
    include: { candidate: true, skill: true, items: { orderBy: { order: 'asc' } } },
    orderBy: { submittedAt: 'asc' },
  })
  return (
    <div>
      <PageHeader title="Flagged assessments and review requests" kicker="Queue">
        <span className="font-mono">{rows.length}</span> waiting
      </PageHeader>
      {!rows.length ? (
        <Card>
          <EmptyState icon={ClipboardList}>No assessments waiting for review.</EmptyState>
        </Card>
      ) : (
        <div className="space-y-6">
          {rows.map((a) => {
            const integ = json<{
              tabSwitches: number
              pastes: number
              fullscreenExits: number
              flags: string[]
            }>(a.integrity, { tabSwitches: 0, pastes: 0, fullscreenExits: 0, flags: [] })
            return (
              <Card key={a.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-title-md text-on-surface">
                    {a.candidate.firstName} {a.candidate.lastName} ·{' '}
                    {a.type === 'EXAM' ? `${a.skill?.name} exam` : `AI interview: ${a.targetRoleTitle}`}
                  </h2>
                  <StatusChip tone={a.status === 'FLAGGED' ? 'warning' : 'info'}>
                    {a.status === 'FLAGGED'
                      ? 'Flagged'
                      : a.status === 'HUMAN_REVIEW'
                        ? 'Human review requested'
                        : 'Waiting for score'}
                  </StatusChip>
                </div>
                <p className="text-body-sm text-text-secondary">
                  Submitted{' '}
                  {a.submittedAt
                    ? `${formatDateTime(a.submittedAt)} · ${relativeAge(t.getTime() - a.submittedAt.getTime())}`
                    : ''}{' '}
                  · tab switches <span className="font-mono">{integ.tabSwitches}</span> · pastes{' '}
                  <span className="font-mono">{integ.pastes}</span>
                  {integ.flags.length ? ` · flags: ${integ.flags.join(', ')}` : ''}
                </p>
                {a.humanReviewNote && (
                  <p className="mt-2 text-body-sm text-on-surface">
                    Candidate wrote: &ldquo;{a.humanReviewNote}&rdquo;
                  </p>
                )}
                <div className="mt-4 grid gap-6 lg:grid-cols-2">
                  {a.score !== null && (
                    <ScoreCard s={scoreView({ ...a, skill: a.skill } as Parameters<typeof scoreView>[0])} />
                  )}
                  <div className="space-y-3">
                    <details>
                      <summary className="cursor-pointer text-body-sm text-primary">Answers</summary>
                      <ol className="mt-2 space-y-2 text-body-sm">
                        {a.items.map((i) => (
                          <li key={i.id}>
                            <p className="font-medium text-on-surface">
                              {i.order}. {i.prompt}
                            </p>
                            {i.responseVideoKey && (
                              <video
                                src={storage.getSignedUrl(i.responseVideoKey)}
                                controls
                                className="mt-1 w-48 rounded bg-deep-navy"
                              />
                            )}
                            <p className="text-on-surface">
                              {i.kind === 'MCQ'
                                ? i.response === null
                                  ? 'Not answered'
                                  : `${json<string[]>(i.options, [])[Number(i.response)] ?? ''} · ${Number(i.response) === i.correctIndex ? 'correct' : 'incorrect'}`
                                : (i.transcript ?? i.response ?? 'No answer')}
                            </p>
                          </li>
                        ))}
                      </ol>
                    </details>
                    <AssessmentReview id={a.id} score={a.score ?? 0} />
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
