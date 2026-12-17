import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { ownAssessment, sweep } from '@/server/services/assessments'
import { scoreView } from '@/server/serializers/candidate'
import { ScoreCard } from '@/components/domain/ScoreCard'
import { Banner } from '@/components/ui/Misc'
import { formatDate } from '@/lib/dates'
import { LinkButton } from '@/components/ui/Button'
import { PublishToggle, ReviewRequest } from './ResultActions'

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
  const panel = 'rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]'
  const h2 = 'font-heading text-title-lg text-primary'
  const retakeOn = a.retakeAvailableAt?.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })
  return (
    <div className="flex flex-col gap-lg">
      <header>
        <p className="text-label-md text-text-secondary">Assessment result</p>
        <h1 className="mt-xs font-heading text-h1 text-primary">
          {a.type === 'EXAM' ? `${a.skill?.name} exam` : `AI interview: ${a.targetRoleTitle}`}
        </h1>
      </header>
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
        />
      )}
      {a.type === 'EXAM' && a.score !== null && a.status === 'SCORED' && (
        <p className="text-body-md text-on-surface">
          {a.score >= 70
            ? `A verified ${a.skill?.name} badge is on your profile.`
            : `Scores of 70 or more add a verified badge. ${retakeOn ? `You can retake the ${a.skill?.name} exam from ${retakeOn}.` : ''}`}
        </p>
      )}
      {a.score !== null && (
        <section className={panel} aria-labelledby="publish-h">
          <h2 id="publish-h" className={h2}>
            Show it to companies
          </h2>
          <div className="mt-xs">
            <PublishToggle id={a.id} published={a.published} canPublish={a.status === 'SCORED' && !expired} />
          </div>
        </section>
      )}
      {a.score !== null && a.status === 'SCORED' && (
        <section className={panel} aria-labelledby="review-h">
          <h2 id="review-h" className={h2}>
            Think the score is wrong?
          </h2>
          <p className="mt-xs mb-md text-body-sm text-text-secondary">
            A MIYO recruiter rereads your answers within one working day and can change the score.
          </p>
          <ReviewRequest id={a.id} />
        </section>
      )}
      {a.score !== null && (
        <section className={panel} aria-labelledby="expiry-h">
          <h2 id="expiry-h" className={h2}>
            How long it lasts
          </h2>
          <p className="mt-xs text-body-md text-on-surface">
            {expired
              ? 'This score has expired. Retake to show it again.'
              : a.expiresAt
                ? `Valid until ${formatDate(a.expiresAt)}.`
                : 'A score stays valid for 12 months.'}
            {retakeOn && a.retakeAvailableAt! > t ? ` Next attempt from ${retakeOn}.` : ''}
          </p>
        </section>
      )}
      {a.type === 'EXAM' && a.score !== null && (
        <section className={panel}>
          <h2 className={h2}>Question by question</h2>
          <ol className="mt-sm divide-y divide-outline">
            {a.items.map((i) => (
              <li key={i.id} className="flex gap-md py-sm text-body-sm">
                <span className="tabular w-5 shrink-0 text-text-secondary">{i.order}</span>
                <span className="min-w-0 flex-1 text-on-surface">
                  {i.prompt}
                  {i.kind === 'SHORT_TASK' && i.feedback && (
                    <span className="mt-xs block text-text-secondary">{i.feedback}</span>
                  )}
                </span>
                <span
                  className={
                    i.kind === 'SHORT_TASK'
                      ? 'tabular shrink-0 text-on-surface'
                      : i.itemScore
                        ? 'shrink-0 font-semibold text-success'
                        : 'shrink-0 text-text-secondary'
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
        </section>
      )}
      <div>
        <LinkButton href="/c/assessments" variant="secondary">
          Back to assessments
        </LinkButton>
      </div>
    </div>
  )
}
