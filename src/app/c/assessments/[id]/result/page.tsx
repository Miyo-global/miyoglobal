import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { ownAssessment, sweep } from '@/server/services/assessments'
import { scoreView } from '@/server/serializers/candidate'
import { ScoreCard } from '@/components/domain/ScoreCard'
import { Card, Banner } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { ResultActions } from './ResultActions'

export const metadata = { title: 'Result' }

export default async function Result({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const u = await pageUser('CANDIDATE')
  const p = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!p) redirect('/onboarding')
  await sweep(p.id)
  const a = await ownAssessment(p.id, id)
  if (a.status === 'IN_PROGRESS') redirect(`/c/assessments/${id}/${a.type === 'EXAM' ? 'exam' : 'interview'}`)
  const t = await now()
  const integ = json<{ flags: string[] }>(a.integrity, { flags: [] })
  const pending = ['FLAGGED', 'HUMAN_REVIEW', 'SUBMITTED'].includes(a.status)
  const expired = a.status === 'EXPIRED' || (!!a.expiresAt && a.expiresAt <= t)
  const s = scoreView({ ...a, skill: a.skill } as Parameters<typeof scoreView>[0])
  return (
    <div className="flex flex-col gap-lg">
      <h1 className="font-title text-title-lg font-semibold text-primary">
        {a.type === 'EXAM' ? `${a.skill?.name} exam` : `AI interview: ${a.targetRoleTitle}`}
      </h1>
      {a.status === 'SUBMITTED' && (
        <Banner tone="info">We&apos;ve saved your answers. Your score will be ready within the hour.</Banner>
      )}
      {a.status === 'FLAGGED' && (
        <Banner tone="warning">
          Pending review by the MIYO desk. Something in the session needs a person to look at it. You can show
          the score once it is cleared.
        </Banner>
      )}
      {a.status === 'HUMAN_REVIEW' && (
        <Banner tone="info">
          You asked for a human review. A MIYO recruiter will check the score within one working day.
        </Banner>
      )}
      {a.reviewNote && (
        <Banner tone="info" title="Note from the MIYO desk">
          &ldquo;{a.reviewNote}&rdquo;
        </Banner>
      )}
      {a.score !== null && (
        <ScoreCard
          s={s}
          pending={pending}
          integrity={
            integ.flags.length
              ? `Integrity: ${integ.flags.length} flag${integ.flags.length > 1 ? 's' : ''} sent for human review`
              : 'Integrity: no flags'
          }
          footer={
            <ResultActions
              id={a.id}
              published={a.published}
              canPublish={a.status === 'SCORED' && !expired}
              canReview={a.status === 'SCORED'}
            />
          }
        />
      )}
      {a.type === 'EXAM' && a.score !== null && (
        <Card>
          <h2 className="text-title-md text-on-surface">Question by question</h2>
          <ol className="mt-2 divide-y divide-outline">
            {a.items.map((i) => (
              <li key={i.id} className="flex gap-3 py-2 text-body-sm">
                <span className="font-mono text-text-secondary">{i.order}</span>
                <span className="min-w-0 flex-1 text-on-surface">
                  {i.prompt}
                  {i.kind === 'SHORT_TASK' && i.feedback && (
                    <span className="mt-1 block text-text-secondary">{i.feedback}</span>
                  )}
                </span>
                <span
                  className={
                    i.kind === 'SHORT_TASK'
                      ? 'font-mono text-on-surface'
                      : i.itemScore
                        ? 'text-success'
                        : 'text-text-secondary'
                  }
                >
                  {i.kind === 'SHORT_TASK'
                    ? `${i.itemScore ?? 0}/100`
                    : i.itemScore
                      ? 'Correct'
                      : i.response === null
                        ? 'Not answered'
                        : 'Incorrect'}
                </span>
              </li>
            ))}
          </ol>
        </Card>
      )}
      {a.type === 'EXAM' && a.score !== null && a.status === 'SCORED' && (
        <p className="text-body-sm text-on-surface">
          {a.score >= 70
            ? `A verified ${a.skill?.name} badge is on your profile.`
            : `Scores of 70 or more add a verified badge. ${a.retakeAvailableAt ? `You can retake the ${a.skill?.name} exam from ${a.retakeAvailableAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}.` : ''}`}
        </p>
      )}
      <LinkButton href="/c/assessments" variant="secondary">
        Back to assessments
      </LinkButton>
    </div>
  )
}
