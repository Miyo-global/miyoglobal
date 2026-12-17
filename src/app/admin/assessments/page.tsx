import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { scoreView } from '@/server/serializers/candidate'
import { storage } from '@/server/adapters/storage'
import { PageHeader, EmptyState } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { ScoreCard } from '@/components/domain/ScoreCard'
import Link from 'next/link'
import { ChevronRight, ClipboardList, ShieldAlert } from '@/components/icons'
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
  const next = a ? rows[(rows.indexOf(a) + 1) % rows.length] : null
  const integ = a ? integOf(a) : null
  const state = (x: (typeof rows)[number]) =>
    x.status === 'FLAGGED'
      ? 'Flagged'
      : x.status === 'HUMAN_REVIEW'
        ? 'Human review requested'
        : 'Waiting for score'
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Flagged assessments and review requests" kicker="Review">
        Integrity flags and review requests, oldest first. Integrity signals are never shown to companies.{' '}
        <span className="tabular">{rows.length}</span> waiting.
      </PageHeader>
      {!a || !integ ? (
        <EmptyState icon={ClipboardList}>No assessments waiting for review.</EmptyState>
      ) : (
        <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(240px,300px)_minmax(0,1fr)]">
          <nav
            aria-label="Assessment queue"
            className="min-w-0 overflow-hidden rounded-xl border border-outline bg-surface-card"
          >
            <p className="border-b border-outline px-lg py-md text-label-sm text-text-secondary">
              Flagged attempts · <span className="tabular">{rows.length}</span>
            </p>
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
                        'flex flex-col gap-xs border-l-4 px-lg py-md hover:bg-surface',
                        on ? 'border-brand-gold bg-surface' : 'border-transparent',
                      )}
                    >
                      <span className="flex items-start justify-between gap-md">
                        <span className="min-w-0 font-heading text-title-md text-primary">
                          {r.candidate.firstName} {r.candidate.lastName}
                        </span>
                        {r.submittedAt && (
                          <span className="tabular shrink-0 text-label-sm text-text-secondary">
                            {relativeAge(t.getTime() - r.submittedAt.getTime())}
                          </span>
                        )}
                      </span>
                      <span className="text-body-sm text-text-secondary">{title(r)}</span>
                      <span className="flex flex-wrap items-center gap-sm">
                        <StatusChip tone={r.status === 'FLAGGED' ? 'danger' : 'warning'}>
                          {r.status === 'FLAGGED'
                            ? `${ig.tabSwitches} tab switches · ${ig.pastes} pastes`
                            : state(r)}
                        </StatusChip>
                        {r.score !== null && (
                          <span className="tabular text-label-sm text-on-surface">Score {r.score}</span>
                        )}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
          <section className="flex min-w-0 flex-col gap-lg rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]">
            <header className="flex flex-wrap items-start justify-between gap-md">
              <div className="min-w-0">
                <h2 className="break-words font-heading text-h2 text-primary">
                  {a.candidate.firstName} {a.candidate.lastName} · {title(a)}
                </h2>
                <p className="mt-xs text-body-sm text-text-secondary">
                  Submitted{' '}
                  {a.submittedAt
                    ? `${formatDateTime(a.submittedAt)} · ${relativeAge(t.getTime() - a.submittedAt.getTime())}`
                    : 'not yet'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-sm">
                <StatusChip tone={a.status === 'FLAGGED' ? 'warning' : 'info'}>{state(a)}</StatusChip>
                {a.score !== null && (
                  <span className="tabular rounded-full bg-surface-container px-[10px] py-[4px] text-label-sm font-semibold">
                    Auto score {a.score} / 100
                  </span>
                )}
              </div>
            </header>
            <div className="grid min-w-0 gap-lg md:grid-cols-2">
              <div className="min-w-0 rounded-lg border border-danger-border/60 bg-danger-container/50 p-lg text-on-danger-container">
                <h3 className="flex items-center gap-sm text-label-lg font-semibold">
                  <ShieldAlert size={16} strokeWidth={1.75} aria-hidden /> Restricted integrity log
                </h3>
                <dl className="mt-sm grid grid-cols-[1fr_auto] gap-x-md gap-y-xs text-body-sm">
                  <dt>Tab switches</dt>
                  <dd className="tabular text-right">{integ.tabSwitches}</dd>
                  <dt>Pastes</dt>
                  <dd className="tabular text-right">{integ.pastes}</dd>
                  <dt>Fullscreen exits</dt>
                  <dd className="tabular text-right">{integ.fullscreenExits}</dd>
                </dl>
                {integ.flags.length > 0 && (
                  <p className="mt-sm break-words text-body-sm">Flags: {integ.flags.join(', ')}</p>
                )}
              </div>
              <div className="min-w-0 rounded-lg border border-outline bg-surface p-lg">
                <h3 className="text-label-lg font-semibold text-on-surface">Candidate&rsquo;s side</h3>
                <p className="mt-sm break-words text-body-sm text-on-surface">
                  {a.humanReviewNote ? (
                    <>Candidate wrote: &ldquo;{a.humanReviewNote}&rdquo;</>
                  ) : a.humanReviewRequested ? (
                    'Asked for a human review without a note.'
                  ) : (
                    'No note from the candidate.'
                  )}
                </p>
              </div>
            </div>
            {a.score !== null && (
              <div className="min-w-0">
                <h3 className="mb-md font-heading text-title-lg text-primary">Rubric breakdown</h3>
                <ScoreCard s={scoreView({ ...a, skill: a.skill } as Parameters<typeof scoreView>[0])} />
              </div>
            )}
            <details className="min-w-0 rounded-lg border border-outline">
              <summary className="flex min-h-[48px] cursor-pointer items-center px-lg text-label-md text-primary">
                Answers ({a.items.length})
              </summary>
              <ol className="flex flex-col divide-y divide-outline border-t border-outline px-lg text-body-sm">
                {a.items.map((i) => (
                  <li key={i.id} className="min-w-0 py-md">
                    <p className="break-words font-semibold text-on-surface">
                      {i.order}. {i.prompt}
                    </p>
                    {i.responseVideoKey && (
                      <video
                        src={storage.getSignedUrl(i.responseVideoKey)}
                        controls
                        className="mt-xs w-full max-w-[12rem] rounded-lg bg-deep-navy"
                      />
                    )}
                    <p className="break-words text-on-surface">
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
            {next && next.id !== a.id && (
              <Link
                href={`/admin/assessments?id=${next.id}`}
                className="inline-flex min-h-[44px] items-center gap-xs self-end text-label-md font-semibold text-primary hover:text-secondary-navy"
              >
                Next in queue
                <ChevronRight size={16} strokeWidth={2} aria-hidden />
              </Link>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
