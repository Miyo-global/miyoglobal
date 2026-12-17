import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { scoreView } from '@/server/serializers/candidate'
import { storage } from '@/server/adapters/storage'
import { PageHeader, EmptyState, Card } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { ScoreCard } from '@/components/domain/ScoreCard'
import Link from 'next/link'
import { ClipboardList, ShieldAlert } from '@/components/icons'
import { cn } from '@/lib/cn'
import { formatDateTime, relativeAge } from '@/lib/dates'
import { AssessmentReview } from './AssessmentReview'

export const metadata = { title: 'Assessments' }

export default async function AdminAssessments({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const sp = await searchParams
  const t = await now()
  const rows = await db.assessment.findMany({
    where: { status: { in: ['FLAGGED', 'HUMAN_REVIEW', 'SUBMITTED'] } },
    include: { candidate: true, skill: true, items: { orderBy: { order: 'asc' } } },
    orderBy: { submittedAt: 'asc' },
  })
  const integOf = (a: (typeof rows)[number]) =>
    json<{ tabSwitches: number; pastes: number; fullscreenExits: number; flags: string[] }>(a.integrity, {
      tabSwitches: 0,
      pastes: 0,
      fullscreenExits: 0,
      flags: [],
    })
  const title = (a: (typeof rows)[number]) =>
    a.type === 'EXAM' ? `${a.skill?.name} exam` : `AI interview: ${a.targetRoleTitle}`
  const a = rows.find((r) => r.id === sp.id) ?? rows[0]
  const integ = a ? integOf(a) : null
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Flagged assessments and review requests">
        Inspect integrity flags and human-review requests. Integrity signals are never shown to recruiters.{' '}
        <span className="font-mono">{rows.length}</span> waiting.
      </PageHeader>
      {!a || !integ ? (
        <Card>
          <EmptyState icon={ClipboardList}>No assessments waiting for review.</EmptyState>
        </Card>
      ) : (
        <div className="grid items-start gap-xl lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <nav
            aria-label="Assessment queue"
            className="overflow-hidden rounded-md border border-outline bg-surface-card"
          >
            <div className="border-b border-outline bg-surface-container px-lg py-md text-label-md text-text-secondary">
              Flagged attempts (<span className="font-mono">{rows.length}</span>)
            </div>
            <ul className="divide-y divide-outline">
              {rows.map((r) => {
                const ig = integOf(r)
                const on = r.id === a.id
                return (
                  <li key={r.id}>
                    <Link
                      href={`/admin/assessments?id=${r.id}`}
                      aria-current={on ? 'true' : undefined}
                      className={cn(
                        'flex flex-col gap-xs px-lg py-lg hover:bg-surface',
                        on && 'border-l-4 border-primary bg-info-container/40',
                      )}
                    >
                      <span className="flex items-start justify-between gap-md">
                        <span className="text-label-lg font-semibold text-primary">
                          {r.candidate.firstName} {r.candidate.lastName}
                        </span>
                        {r.submittedAt && (
                          <span className="shrink-0 font-mono text-mono-sm text-danger">
                            {relativeAge(t.getTime() - r.submittedAt.getTime())}
                          </span>
                        )}
                      </span>
                      <span className="text-body-sm text-text-secondary">{title(r)}</span>
                      <span className="flex flex-wrap items-center gap-sm text-label-sm">
                        <span
                          className={cn(
                            'rounded-sm px-sm py-[2px]',
                            r.status === 'FLAGGED'
                              ? 'bg-danger-container text-on-danger-container'
                              : 'bg-warning-container text-on-warning-container',
                          )}
                        >
                          {r.status === 'FLAGGED'
                            ? `${ig.tabSwitches} tab switches · ${ig.pastes} pastes`
                            : r.status === 'HUMAN_REVIEW'
                              ? 'Human review requested'
                              : 'Waiting for score'}
                        </span>
                        {r.score !== null && (
                          <span className="font-mono text-mono-sm text-on-surface">Score: {r.score}/100</span>
                        )}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
          <section className="flex flex-col gap-lg rounded-md border border-outline bg-surface-card p-xl">
            <header className="flex items-start justify-between gap-md border-b border-outline pb-lg">
              <div>
                <h2 className="font-headline text-headline-md text-primary">
                  {a.candidate.firstName} {a.candidate.lastName} · {title(a)}
                </h2>
                <p className="mt-xs text-body-sm text-text-secondary">
                  Submitted{' '}
                  {a.submittedAt
                    ? `${formatDateTime(a.submittedAt)} · ${relativeAge(t.getTime() - a.submittedAt.getTime())}`
                    : ''}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-sm">
                {a.score !== null && (
                  <span className="rounded-sm border border-outline bg-surface-container px-sm py-xs font-mono text-mono-sm">
                    Auto score: {a.score} / 100
                  </span>
                )}
                <StatusChip tone={a.status === 'FLAGGED' ? 'warning' : 'info'}>
                  {a.status === 'FLAGGED'
                    ? 'Flagged'
                    : a.status === 'HUMAN_REVIEW'
                      ? 'Human review requested'
                      : 'Waiting for score'}
                </StatusChip>
              </div>
            </header>
            <div className="rounded-md border border-danger-container bg-danger-container/60 p-lg text-on-danger-container">
              <p className="flex items-center gap-sm text-label-lg font-semibold">
                <ShieldAlert size={16} strokeWidth={1.75} aria-hidden /> Restricted integrity log
              </p>
              <ul className="mt-sm list-disc space-y-xs pl-xl text-body-sm">
                <li>
                  Tab switches: <span className="font-mono">{integ.tabSwitches}</span>
                </li>
                <li>
                  Pastes: <span className="font-mono">{integ.pastes}</span>
                </li>
                <li>
                  Fullscreen exits: <span className="font-mono">{integ.fullscreenExits}</span>
                </li>
                {integ.flags.length > 0 && <li>Flags: {integ.flags.join(', ')}</li>}
              </ul>
            </div>
            {a.humanReviewNote && (
              <p className="text-body-sm text-on-surface">
                Candidate wrote: &ldquo;{a.humanReviewNote}&rdquo;
              </p>
            )}
            {a.score !== null && (
              <div>
                <h3 className="mb-md font-headline text-title-lg text-primary">Rubric breakdown</h3>
                <ScoreCard s={scoreView({ ...a, skill: a.skill } as Parameters<typeof scoreView>[0])} />
              </div>
            )}
            <details>
              <summary className="cursor-pointer text-label-md text-primary">Answers</summary>
              <ol className="mt-sm flex flex-col gap-sm text-body-sm">
                {a.items.map((i) => (
                  <li key={i.id}>
                    <p className="font-semibold text-on-surface">
                      {i.order}. {i.prompt}
                    </p>
                    {i.responseVideoKey && (
                      <video
                        src={storage.getSignedUrl(i.responseVideoKey)}
                        controls
                        className="mt-xs w-48 rounded bg-deep-navy"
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
            <div className="border-t border-outline pt-lg">
              <AssessmentReview key={a.id} id={a.id} score={a.score ?? 0} />
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
