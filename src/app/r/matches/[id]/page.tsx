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
import { ArrowLeft } from '@/components/icons'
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
  return (
    <div className="-m-lg flex flex-col sm:-m-2xl">
      <header className="flex flex-wrap items-center justify-between gap-md border-b border-outline bg-surface-card px-lg py-md sm:px-xl">
        <div className="flex min-w-0 flex-wrap items-center gap-sm">
          <Link href="/r/matches" className="inline-flex items-center gap-xs text-label-md text-primary">
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden /> Matches
          </Link>
          <h1 className="font-headline text-title-lg text-primary">
            {name} · {m.role.title}
          </h1>
          <StatusChip tone={m.status === 'ACTIVE' ? 'success' : m.status === 'HIRED' ? 'gold' : 'neutral'}>
            {stageLabel}
          </StatusChip>
          <span className="w-full text-body-sm text-text-secondary">
            {c.currentTitle} · <span className="font-mono">{m.role.ref}</span>
            {m.source === 'SELECT' && ' · via MIYO Select'}
          </span>
        </div>
        <div className="flex items-center gap-sm">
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
      </header>
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <section className="flex min-w-0 flex-col gap-lg p-lg sm:p-xl lg:col-span-8 lg:border-r lg:border-outline">
          {due && m.status === 'ACTIVE' && ['INTERVIEW_SCHEDULED', 'CHATTING'].includes(m.stage) && (
            <OutcomeCard interviewId={due.id} name={c.firstName} />
          )}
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
        </section>
        <aside className="flex flex-col gap-lg bg-surface-card p-lg sm:p-xl lg:col-span-4">
          <div>
            <h2 className="text-title-md text-primary">Revealed contact details</h2>
            <p className="mt-xs font-mono text-mono-sm text-text-secondary">
              <a className="underline" href={`mailto:${v.contact?.email}`}>
                {v.contact?.email}
              </a>
              {v.contact?.phone && (
                <>
                  <br />
                  {v.contact.phone}
                </>
              )}
              {v.contact?.linkedinUrl && (
                <>
                  <br />
                  <span className="break-all">{v.contact.linkedinUrl}</span>
                </>
              )}
            </p>
            {v.contact?.resumeUrl && (
              <a
                className="mt-xs inline-block text-label-md text-primary underline"
                href={v.contact.resumeUrl}
              >
                Download consented resume
              </a>
            )}
            <p className="mt-sm text-body-sm text-text-secondary">
              {c.city} · {v.years} yrs · {v.noticeDays} days notice · expects {v.payDisplay} · Fit at request{' '}
              <span className="font-mono">{m.fitScore}</span>
            </p>
          </div>
          <div className="border-t border-outline pt-md">
            <h3 className="text-label-md font-semibold text-primary">Published scores</h3>
            <p className="mt-xs text-body-sm text-text-secondary">
              {v.scores.length
                ? v.scores.map((s) => `${s.label}: ${s.score}/100`).join(' · ')
                : 'No published scores yet.'}
            </p>
          </div>
          {ivs.length > 0 && (
            <div className="border-t border-outline pt-md">
              <h3 className="text-label-md font-semibold text-primary">Interviews</h3>
              <ul className="mt-xs flex flex-col gap-sm text-body-sm">
                {ivs.map((iv) => (
                  <li key={iv.id}>
                    <StatusChip
                      tone={iv.status === 'CONFIRMED' ? 'success' : iv.status === 'DONE' ? 'info' : 'neutral'}
                    >
                      {iv.status.toLowerCase().replace('_', ' ')}
                    </StatusChip>
                    {iv.rating && <span className="ml-sm font-mono">{iv.rating}/5</span>}
                    {iv.feedback && <p className="mt-xs text-on-surface">{iv.feedback}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {m.status === 'HIRED' && (
            <div className="border-t border-outline pt-md" data-testid="ats-status">
              <h3 className="text-label-md font-semibold text-primary">MIYO ATS</h3>
              {hook ? (
                <p className="mt-xs text-body-sm text-on-surface">
                  <StatusChip tone={hook.status === 'FAILED' ? 'danger' : 'success'}>
                    {hook.status === 'FAILED' ? 'Not delivered' : 'Hire sent'}
                  </StatusChip>{' '}
                  <span className="font-mono text-mono-sm text-text-secondary">
                    {hook.createdAt.toISOString().slice(0, 16).replace('T', ' ')} UTC
                  </span>
                  <span className="mt-xs block text-text-secondary">
                    Signed hire record sent to the MIYO ATS (test adapter in this beta).
                    {m.hiredStartDate && ` Start date ${m.hiredStartDate}.`}
                  </span>
                </p>
              ) : (
                <p className="mt-xs text-body-sm text-text-secondary">
                  Waiting to send the hire to the MIYO ATS.
                </p>
              )}
            </div>
          )}
          <div className="border-t border-outline pt-md">
            <NotesCard
              matchId={id}
              notes={notes.map((n) => ({
                id: n.id,
                body: n.body,
                author: authors[n.authorId] ?? '',
                at: n.createdAt.toISOString(),
              }))}
            />
          </div>
        </aside>
      </div>
    </div>
  )
}
