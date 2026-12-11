import Link from 'next/link'
import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { threadPageData } from '@/server/services/thread-page'
import { loadCandidate, toCandidateView } from '@/server/serializers/candidate'
import { ChatThread } from '@/components/domain/ChatThread'
import { ScoreCard } from '@/components/domain/ScoreCard'
import { StageMenu } from '@/components/match/StageMenu'
import { ThreadMenu } from '@/components/match/ThreadMenu'
import { NotesCard, OutcomeCard } from '@/components/match/CompanyRail'
import { MatchList, matchListData } from '@/components/match/MatchList'
import { Card, Monogram } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { ArrowLeft } from '@/components/icons'
import { STAGE_LABEL, type Stage } from '@/lib/types'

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
  const v = toCandidateView(c, { revealed: true, at: d.t })
  const name = `${c.firstName} ${c.lastName}`
  const notes = await db.matchNote.findMany({ where: { matchId: id }, orderBy: { createdAt: 'asc' } })
  const authors = Object.fromEntries(
    (await db.user.findMany({ where: { id: { in: notes.map((n) => n.authorId) } } })).map((x) => [
      x.id,
      x.fullName,
    ]),
  )
  const ivs = Object.values(d.interviews)
  const due = ivs.find((iv) => iv.status === 'CONFIRMED' && iv.chosenSlot && new Date(iv.chosenSlot) < d.t)
  const list = await matchListData(ctx.company.id, {})
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px] 2xl:grid-cols-[320px_minmax(0,1fr)_300px]">
      <div className="hidden 2xl:block">
        <MatchList {...list} serverNow={d.t.toISOString()} activeId={id} compact />
      </div>
      <div className="min-w-0 space-y-3">
        <Link
          href="/r/matches"
          className="inline-flex h-11 items-center gap-1 text-body-sm text-primary 2xl:hidden"
        >
          <ArrowLeft size={16} strokeWidth={1.5} /> Matches
        </Link>
        <header className="flex flex-wrap items-start gap-3">
          <Monogram text={v.initial} />
          <div className="min-w-0 flex-1">
            <h1 className="font-headline text-headline-md text-primary">{name}</h1>
            <p className="text-body-sm text-text-secondary">
              {c.currentTitle} · {m.role.title} · <span className="font-mono">{m.role.ref}</span>
              {m.source === 'SELECT' && ' · via MIYO Select'}
            </p>
          </div>
          <StatusChip tone={m.status === 'ACTIVE' ? 'success' : m.status === 'HIRED' ? 'gold' : 'neutral'}>
            {m.status === 'ACTIVE' ? STAGE_LABEL[m.stage as Stage] : m.status.toLowerCase()}
          </StatusChip>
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
        </header>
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
      </div>
      <aside className="space-y-4">
        <Card>
          <h2 className="text-title-md text-on-surface">Contact</h2>
          <ul className="mt-2 space-y-1 text-body-sm">
            <li>
              <a className="text-primary underline" href={`mailto:${v.contact?.email}`}>
                {v.contact?.email}
              </a>
            </li>
            {v.contact?.phone && <li className="font-mono">{v.contact.phone}</li>}
            {v.contact?.linkedinUrl && <li className="break-all">{v.contact.linkedinUrl}</li>}
            {v.contact?.resumeUrl && (
              <li>
                <a className="text-primary underline" href={v.contact.resumeUrl}>
                  Download resume
                </a>
              </li>
            )}
          </ul>
          <p className="mt-2 text-body-sm text-on-surface">
            {c.city} · {v.years} yrs · {v.noticeDays} days notice · expects {v.payDisplay}
          </p>
          <p className="mt-1 text-body-sm text-text-secondary">
            Fit at request: <span className="font-mono">{m.fitScore}</span>
          </p>
        </Card>
        {v.scores.slice(0, 2).map((s) => (
          <ScoreCard key={s.id} s={s} compact />
        ))}
        {ivs.length > 0 && (
          <Card>
            <h2 className="text-title-md text-on-surface">Interviews</h2>
            <ul className="mt-2 space-y-2 text-body-sm">
              {ivs.map((iv) => (
                <li key={iv.id}>
                  <StatusChip
                    tone={iv.status === 'CONFIRMED' ? 'success' : iv.status === 'DONE' ? 'info' : 'neutral'}
                  >
                    {iv.status.toLowerCase().replace('_', ' ')}
                  </StatusChip>
                  {iv.rating && <span className="ml-2 font-mono">{iv.rating}/5</span>}
                  {iv.feedback && <p className="mt-1 text-on-surface">{iv.feedback}</p>}
                </li>
              ))}
            </ul>
          </Card>
        )}
        <NotesCard
          matchId={id}
          notes={notes.map((n) => ({
            id: n.id,
            body: n.body,
            author: authors[n.authorId] ?? '',
            at: n.createdAt.toISOString(),
          }))}
        />
      </aside>
    </div>
  )
}
