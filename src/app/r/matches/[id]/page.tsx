import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { threadPageData } from '@/server/services/thread-page'
import { loadCandidate, toCandidateView, identityShared } from '@/server/serializers/candidate'
import { ChatThread } from '@/components/domain/ChatThread'
import { StageMenu } from '@/components/match/StageMenu'
import { ThreadMenu } from '@/components/match/ThreadMenu'
import { NotesCard, OutcomeCard } from '@/components/match/CompanyRail'
import { StatusChip } from '@/components/ui/Chips'
import { ArrowLeft, ArrowUpRight, Check, ChevronDown, Download } from '@/components/icons'
import { LinkButton } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { noticeLabel } from '@/lib/sample-people'
import { formatDateTime, zoneFor } from '@/lib/dates'
import { STAGES, STAGE_LABEL } from '@/lib/types'
import { matchStatusLabel } from '@/lib/match-status'

export const metadata = { title: 'Match' }

export default async function RecruiterThread({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const d = await threadPageData(u, id)
  const { m } = d
  if (!m.acceptedAt) redirect(`/r/roles/${m.roleId}?tab=matches`)
  const c = (await loadCandidate(m.candidateId))!
  const v = toCandidateView(c, { revealed: identityShared(m), at: d.t })
  const name = v.displayName
  const hook = await db.outboundWebhook.findUnique({ where: { matchId: id } })
  const notes = await db.matchNote.findMany({ where: { matchId: id }, orderBy: { createdAt: 'asc' } })
  const authors = Object.fromEntries(
    (await db.user.findMany({ where: { id: { in: notes.map((n) => n.authorId) } } })).map((x) => [
      x.id,
      x.fullName,
    ]),
  )
  const ivs = Object.values(d.interviews)
  const due = ivs.find((iv) => iv.status === 'CONFIRMED' && iv.chosenSlot && new Date(iv.chosenSlot) < d.t)
  const stageLabel = matchStatusLabel(m)
  const stageAt = STAGES.indexOf(m.stage as (typeof STAGES)[number])
  return (
    <div>
      <header className="mb-xl">
        <Link
          href="/r/matches"
          className="-ml-sm inline-flex min-h-[44px] items-center gap-xs rounded-[10px] px-sm text-label-md text-text-secondary hover:bg-surface-container hover:text-primary"
        >
          <ArrowLeft size={16} strokeWidth={1.8} aria-hidden /> Matches
        </Link>
        <div className="mt-xs flex flex-wrap items-end justify-between gap-x-xl gap-y-md">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-md gap-y-xs">
              <h1 className="font-heading text-h1 text-primary">{name}</h1>
              <StatusChip
                tone={m.status === 'ACTIVE' ? 'success' : m.status === 'HIRED' ? 'gold' : 'neutral'}
              >
                {stageLabel}
              </StatusChip>
            </div>
            <p className="mt-xs text-body-md text-text-secondary">
              {m.role.title} · {m.role.ref}
              {c.currentTitle && c.currentTitle !== m.role.title && ` · ${c.currentTitle}`}
              {m.source === 'SELECT' && ' · via MIYO Select'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-sm">
            {m.status === 'ACTIVE' && (
              <StageMenu
                matchId={id}
                stage={m.stage}
                name={name}
                hadInterview={ivs.some((iv) => ['CONFIRMED', 'DONE'].includes(iv.status))}
                disabled={ctx.hasSeat ? null : 'You need a seat to move stages.'}
              />
            )}
            <ThreadMenu
              matchId={id}
              side="COMPANY"
              targetId={m.candidateId}
              targetType="CANDIDATE"
              canWithdraw={false}
            />
          </div>
        </div>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,1fr)]">
        <section aria-label="Conversation" className="flex min-w-0 flex-col gap-lg">
          {due && m.status === 'ACTIVE' && ['INTERVIEW_SCHEDULED', 'CHATTING'].includes(m.stage) && (
            <OutcomeCard interviewId={due.id} name={c.firstName} />
          )}
          <div className="rounded-xl border border-outline bg-surface-card p-md sm:p-xl">
            <ChatThread
              matchId={id}
              side="COMPANY"
              initial={d.messages}
              interviews={d.interviews}
              readOnly={d.readOnly}
              serverNow={d.t.toISOString()}
              replyBy={d.replyBy}
              replyBanner={d.replyBanner}
              viewerZone={d.viewerZone}
              otherZone={d.otherZone}
              videoQuestions={d.videoQuestions}
              canPropose={d.canPropose && m.status === 'ACTIVE'}
              asyncQuestions={d.asyncQuestions}
            />
          </div>
        </section>
        <aside aria-label="Match context" className="flex min-w-0 flex-col gap-md">
          <RailSection title="Candidate" open>
            <p className="text-body-sm text-on-surface">
              {c.city} · {v.years} yrs · {noticeLabel(v.noticeDays)}
              {v.payDisplay && ` · expects ${v.payDisplay}`}
            </p>
            <p className="mt-xs text-label-sm text-text-secondary">
              Fit at request <span className="tabular">{m.fitScore}</span>
            </p>
            {v.contact && (
              <div className="mt-md border-t border-outline pt-md">
                <h3 className="text-label-md text-text-secondary">Revealed contact details</h3>
                <ul className="mt-xs space-y-xs text-body-sm text-on-surface">
                  <li>
                    <a className="break-all underline underline-offset-2" href={`mailto:${v.contact.email}`}>
                      {v.contact.email}
                    </a>
                  </li>
                  {v.contact.phone && <li className="tabular">{v.contact.phone}</li>}
                  {v.contact.linkedinUrl && <li className="break-all">{v.contact.linkedinUrl}</li>}
                </ul>
                {v.contact.resumeUrl && (
                  <LinkButton href={v.contact.resumeUrl} variant="secondary" size="sm" className="mt-md">
                    <Download aria-hidden /> Download consented resume
                  </LinkButton>
                )}
              </div>
            )}
            <div className="mt-md border-t border-outline pt-md">
              <h3 className="text-label-md text-text-secondary">Published scores</h3>
              <p className="mt-xs text-body-sm text-on-surface">
                {v.scores.length
                  ? v.scores.map((s) => `${s.label}: ${s.score}/100`).join(' · ')
                  : 'No published scores yet.'}
              </p>
            </div>
            <LinkButton
              href={`/r/candidates/${m.candidateId}?role=${m.roleId}`}
              variant="ghost"
              size="sm"
              className="-ml-sm mt-sm"
            >
              Full profile <ArrowUpRight aria-hidden />
            </LinkButton>
          </RailSection>

          <RailSection title="Pipeline" open>
            <ol className="space-y-xs" aria-label="Stages">
              {STAGES.map((st, i) => {
                const done = m.status === 'HIRED' || (stageAt >= 0 && i < stageAt)
                const now = m.status !== 'HIRED' && st === m.stage
                return (
                  <li
                    key={st}
                    aria-current={now ? 'step' : undefined}
                    className={cn(
                      'flex items-center gap-sm text-body-sm',
                      now ? 'font-semibold text-primary' : done ? 'text-on-surface' : 'text-text-secondary',
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'grid size-5 shrink-0 place-items-center rounded-full border',
                        now
                          ? 'border-brand-gold bg-brand-gold text-on-brand-gold'
                          : done
                            ? 'border-success bg-success text-on-primary'
                            : 'border-outline-strong',
                      )}
                    >
                      {done && <Check size={12} strokeWidth={3} />}
                    </span>
                    {STAGE_LABEL[st]}
                  </li>
                )
              })}
            </ol>
            {m.status !== 'ACTIVE' && m.status !== 'HIRED' && (
              <p className="mt-sm text-body-sm text-text-secondary">
                {stageLabel}. Stages can no longer change.
              </p>
            )}
            {m.status === 'HIRED' && (
              <div className="mt-md border-t border-outline pt-md" data-testid="ats-status">
                <h3 className="text-label-md text-text-secondary">MIYO ATS</h3>
                {hook ? (
                  <div className="mt-xs text-body-sm text-on-surface">
                    <StatusChip tone={hook.status === 'FAILED' ? 'danger' : 'success'}>
                      {hook.status === 'FAILED' ? 'Not delivered' : 'Hire sent'}
                    </StatusChip>{' '}
                    <span className="tabular text-label-sm text-text-secondary">
                      {hook.createdAt.toISOString().slice(0, 16).replace('T', ' ')} UTC
                    </span>
                    <p className="mt-xs text-text-secondary">
                      Signed hire record sent to the MIYO ATS (test adapter in this beta).
                      {m.hiredStartDate && ` Start date ${m.hiredStartDate}.`}
                    </p>
                  </div>
                ) : (
                  <p className="mt-xs text-body-sm text-text-secondary">
                    Waiting to send the hire to the MIYO ATS.
                  </p>
                )}
              </div>
            )}
          </RailSection>

          <RailSection title="Interviews" count={ivs.length} open={ivs.length > 0}>
            {ivs.length ? (
              <ul className="divide-y divide-outline">
                {ivs.map((iv) => (
                  <li key={iv.id} className="py-sm text-body-sm first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-sm">
                      <StatusChip
                        tone={
                          iv.status === 'CONFIRMED' ? 'success' : iv.status === 'DONE' ? 'info' : 'neutral'
                        }
                      >
                        {iv.status.charAt(0) + iv.status.slice(1).toLowerCase().replace('_', ' ')}
                      </StatusChip>
                      {iv.chosenSlot && (
                        <span className="text-on-surface">
                          {formatDateTime(iv.chosenSlot, zoneFor(m.company.country))}
                        </span>
                      )}
                      {iv.rating && <span className="tabular text-on-surface">{iv.rating}/5</span>}
                    </div>
                    {iv.feedback && <p className="mt-xs text-on-surface">{iv.feedback}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-body-sm text-text-secondary">
                No interviews yet. Use Propose interview under the conversation.
              </p>
            )}
          </RailSection>

          <RailSection title="Role" open={false}>
            <p className="text-body-sm font-semibold text-on-surface">
              {m.role.title} · {m.role.ref}
            </p>
            <p className="mt-xs text-body-sm text-text-secondary">{m.role.summary}</p>
            <LinkButton href={`/r/roles/${m.roleId}`} variant="secondary" size="sm" className="mt-md">
              Open role
            </LinkButton>
          </RailSection>

          <section
            aria-labelledby="private-notes"
            className="rounded-xl border border-dashed border-warning-border bg-warning-container/40 p-lg"
          >
            <NotesCard
              matchId={id}
              notes={notes.map((n) => ({
                id: n.id,
                body: n.body,
                author: authors[n.authorId] ?? '',
                at: n.createdAt.toISOString(),
              }))}
            />
          </section>
        </aside>
      </div>
    </div>
  )
}

function RailSection({
  title,
  count,
  open,
  children,
}: {
  title: string
  count?: number
  open?: boolean
  children: React.ReactNode
}) {
  return (
    <details open={open} className="group rounded-xl border border-outline bg-surface-card">
      <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-md rounded-xl px-lg font-heading text-title-md text-primary [&::-webkit-details-marker]:hidden">
        <span>
          {title}
          {count !== undefined && (
            <span className="tabular ml-sm text-label-md text-text-secondary">{count}</span>
          )}
        </span>
        <ChevronDown
          size={18}
          strokeWidth={1.8}
          className="shrink-0 text-text-secondary transition-transform duration-fast group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div className="px-lg pb-lg">{children}</div>
    </details>
  )
}
