import Image from 'next/image'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { expireDueRecords, buildRoleDeck } from '@/server/services/matching'
import { strengthInput } from '@/server/services/candidate'
import { pitchLock } from '@/server/services/pitch'
import { nextBestAction, computeStrength } from '@/lib/strength'
import { formatDateTime, zoneFor } from '@/lib/dates'
import { Card, Banner, Meter, CompanyMark, RowList, Section } from '@/components/ui/Misc'
import { PageTop } from '@/components/candidate/PageTop'
import { CalendarCheck, MessageSquare } from '@/components/icons'
import { LinkButton } from '@/components/ui/Button'
import { StatusChip, TrustBadge } from '@/components/ui/Chips'
import { TimerChip } from '@/components/ui/TimerChip'
import { ActionButton } from '@/components/candidate/PublishButton'
import { storage } from '@/server/adapters/storage'

export const metadata = { title: 'Home' }

export default async function CandidateHome() {
  const u = await pageUser('CANDIDATE')
  const profile = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!profile || u.onboardingStep !== 'DONE') {
    return (
      <div className="flex flex-col gap-lg">
        <h1 className="font-heading text-h1 text-primary">Hello {u.fullName.split(' ')[0]}</h1>
        <Banner
          tone="info"
          action={
            <LinkButton href="/onboarding" variant="primary" size="sm">
              Finish profile
            </LinkButton>
          }
        >
          Finish your profile to record a pitch.
        </Banner>
      </div>
    )
  }
  await expireDueRecords()
  const t = await now()
  const zone = zoneFor(profile.country)
  const [requests, unreadThreads, pitches, lock, sInput, exams, deck, asks, interviews] = await Promise.all([
    db.match.findMany({
      where: { candidateId: profile.id, status: 'REQUESTED' },
      include: { company: true, role: true },
      orderBy: { respondBy: 'asc' },
    }),
    db.match.findMany({
      where: {
        candidateId: profile.id,
        status: 'ACTIVE',
        messages: { some: { readAt: null, senderUserId: { not: u.id }, kind: { not: 'SYSTEM' } } },
      },
      include: { company: true, role: true },
    }),
    db.pitch.findMany({ where: { candidateId: profile.id }, orderBy: { version: 'desc' } }),
    pitchLock(profile.id),
    strengthInput(profile.id),
    db.candidateSkill.findMany({
      where: { candidateId: profile.id, skill: { hasExam: true } },
      include: { skill: true },
    }),
    profile.visibility === 'PUBLISHED' ? buildRoleDeck(profile.id) : Promise.resolve([]),
    db.selectPermission.findMany({
      where: {
        candidateId: profile.id,
        status: 'PENDING',
        kind: 'SHORTLIST',
        expiresAt: { gt: t },
        request: { status: { notIn: ['CLOSED', 'CANCELLED'] } },
      },
      include: { request: { include: { company: true, role: true } } },
      orderBy: { expiresAt: 'asc' },
    }),
    db.interview.findMany({
      where: {
        match: { candidateId: profile.id, status: 'ACTIVE' },
        status: { in: ['PROPOSED', 'CONFIRMED'] },
        OR: [{ chosenSlot: null }, { chosenSlot: { gte: t } }],
      },
      include: { match: { include: { company: true, role: true } } },
      orderBy: { createdAt: 'asc' },
    }),
  ])
  const latest = pitches.find((p) => p.status !== 'DRAFT' || p.videoKey) ?? null
  const live = pitches.find((p) => p.status === 'PUBLISHED')
  const score = computeStrength(sInput)
  const next = nextBestAction(sInput)
  const unverifiedExams = exams.filter((e) => e.verifiedBy === 'NONE')
  const admin = latest?.reviewedById ? await db.user.findUnique({ where: { id: latest.reviewedById } }) : null
  const reviewer = admin?.fullName.split(' ')[0] ?? 'The MIYO desk'

  const pitchLabel = !latest
    ? 'Not recorded'
    : latest.status === 'PUBLISHED' || (latest.status === 'ARCHIVED' && live)
      ? 'Published'
      : latest.status === 'SUBMITTED'
        ? 'In review'
        : latest.status === 'CHANGES_REQUESTED'
          ? 'Retake requested'
          : latest.status === 'APPROVED'
            ? 'Approved'
            : latest.status === 'REJECTED'
              ? 'Not approved'
              : 'Draft'
  const [lead, ...moreRequests] = requests
  const actionable = !latest || ['DRAFT', 'CHANGES_REQUESTED', 'APPROVED'].includes(latest.status)
  const published = !!latest && (latest.status === 'PUBLISHED' || latest.status === 'ARCHIVED')
  const visibility = VIS[profile.visibility] ?? VIS.DRAFT
  const pending = requests.length + asks.length
  const pitchCopy = latest && (
    <>
      {latest.status === 'DRAFT' && <p>Your recording is saved. Preview it and submit it for review.</p>}
      {latest.status === 'SUBMITTED' && (
        <p>Sent to the MIYO desk. We review pitches within one working day, usually by 18:00 IST.</p>
      )}
      {latest.status === 'CHANGES_REQUESTED' && (
        <p>
          {reviewer} from the MIYO desk asked for a retake: &ldquo;{latest.reviewNote}&rdquo;
        </p>
      )}
      {latest.status === 'REJECTED' && (
        <p>
          {reviewer} from the MIYO desk could not approve this pitch: &ldquo;{latest.reviewNote}
          &rdquo; {lock.reason}
        </p>
      )}
      {latest.status === 'APPROVED' && (
        <p>Approved by the MIYO desk. Publish it to appear in company decks.</p>
      )}
    </>
  )
  const pitchAction = latest && (
    <>
      {latest.status === 'DRAFT' && (
        <LinkButton href="/c/pitch/preview" variant="accent">
          Preview and submit
        </LinkButton>
      )}
      {latest.status === 'CHANGES_REQUESTED' && (
        <LinkButton href="/c/pitch" variant="accent">
          Record again
        </LinkButton>
      )}
      {latest.status === 'APPROVED' && (
        <ActionButton
          url={`/api/pitch/${latest.id}/publish`}
          label="Publish my pitch"
          done="Your pitch is live in company decks."
        />
      )}
    </>
  )

  return (
    <div className="flex flex-col gap-lg">
      <PageTop title={`Hello ${u.fullName.split(' ')[0]}`}>
        {pending
          ? `${pending} ${pending === 1 ? 'decision is' : 'decisions are'} waiting for you.`
          : published
            ? 'Nothing is waiting on you right now.'
            : 'Your next step is below.'}
      </PageTop>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)] lg:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          {lead ? (
            <section className="rounded-xl bg-primary p-5 text-on-primary sm:p-[26px]">
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <span className="rounded-full bg-brand-gold px-[10px] py-[3px] text-label-sm font-bold text-on-brand-gold">
                  Action needed · Match request
                </span>
                <TimerChip
                  deadline={lead.respondBy.toISOString()}
                  serverNow={t.toISOString()}
                  suffix=" left"
                />
              </div>
              <div className="mt-lg flex items-start gap-md">
                <CompanyMark text={lead.company.logoMonogram} size={44} />
                <div className="min-w-0 flex-1">
                  <h2 className="font-heading text-h2 text-on-primary">
                    {lead.company.displayName} wants to match
                  </h2>
                  <p className="mt-xs text-body-md text-navy-100">{lead.role.title}</p>
                  <div className="mt-sm">
                    <TrustBadge tier={lead.company.trustTier} />
                  </div>
                </div>
              </div>
              <p className="mt-lg text-body-md text-navy-100">
                Accept by {formatDateTime(lead.respondBy, zone)} to share your name and contact.
              </p>
              <div className="mt-lg">
                <LinkButton href={`/c/matches/${lead.id}`} variant="accent" size="lg">
                  Review &amp; accept
                </LinkButton>
              </div>
            </section>
          ) : (
            actionable && (
              <section
                className="rounded-xl bg-primary p-5 text-on-primary sm:p-[26px]"
                data-testid={latest ? undefined : 'get-started'}
              >
                {!latest ? (
                  <>
                    <h2 className="font-heading text-h2 text-on-primary">Get into company decks</h2>
                    <p className="mt-sm text-body-md text-navy-100">
                      Companies can&apos;t see you until your pitch is published. It takes about five minutes.
                    </p>
                    <ol className="mt-lg flex flex-col gap-md">
                      {[
                        ['Record your pitch', 'Three guided prompts, 20 seconds each. Retake any prompt.'],
                        ['MIYO desk review', 'Within one working day, usually by 18:00 IST.'],
                        ['Publish', 'You choose when your approved pitch goes live.'],
                      ].map(([title, d], i) => (
                        <li key={title} className="flex gap-md">
                          <span
                            className={`tabular flex size-7 shrink-0 items-center justify-center rounded-full text-label-sm font-bold ${i === 0 ? 'bg-brand-gold text-on-brand-gold' : 'bg-navy-100/15 text-on-primary'}`}
                            aria-hidden
                          >
                            {i + 1}
                          </span>
                          <span className="text-body-sm">
                            <span className="block font-semibold text-on-primary">{title}</span>
                            <span className="text-navy-100">{d}</span>
                          </span>
                        </li>
                      ))}
                    </ol>
                    <div className="mt-lg flex flex-col gap-sm sm:flex-row">
                      <LinkButton href="/c/pitch" variant="accent" size="lg">
                        Record my pitch
                      </LinkButton>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-sm">
                      <h2 className="font-heading text-h2 text-on-primary">Your pitch</h2>
                      <PitchChip status={latest.status} />
                    </div>
                    <div className="mt-sm text-body-md text-navy-100">{pitchCopy}</div>
                    <div className="mt-lg flex flex-wrap gap-sm">{pitchAction}</div>
                  </>
                )}
              </section>
            )
          )}

          {(moreRequests.length > 0 || asks.length > 0) && (
            <Section title="Requests waiting for you">
              <RowList>
                {moreRequests.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center gap-md px-lg py-md">
                    <CompanyMark text={m.company.logoMonogram} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-on-surface">{m.company.displayName} wants to match</p>
                      <p className="text-body-sm text-text-secondary">
                        {m.role.title} · reply by {formatDateTime(m.respondBy, zone)}
                      </p>
                    </div>
                    <LinkButton href={`/c/matches/${m.id}`} size="sm">
                      Review &amp; accept
                    </LinkButton>
                  </li>
                ))}
                {asks.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-md px-lg py-md">
                    <CompanyMark text={a.request.company.logoMonogram} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-on-surface">
                        Can we show you to {a.request.company.displayName}?
                      </p>
                      <p className="text-body-sm text-text-secondary">
                        {a.request.role.title} · answer by {formatDateTime(a.expiresAt, zone)}
                      </p>
                    </div>
                    <LinkButton href="/c/select" size="sm" variant={lead ? 'secondary' : 'primary'}>
                      See what would be shared
                    </LinkButton>
                  </li>
                ))}
              </RowList>
            </Section>
          )}

          {latest && !published && !(actionable && !lead) && (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <h2 className="font-heading text-title-lg text-primary">Your pitch</h2>
                <PitchChip status={latest.status} />
              </div>
              <div className="mt-md flex gap-lg">
                {latest.posterKey && (
                  <Image
                    unoptimized
                    width={64}
                    height={112}
                    src={storage.getSignedUrl(latest.posterKey)}
                    alt=""
                    className="h-28 w-16 shrink-0 rounded-lg bg-deep-navy object-cover"
                  />
                )}
                <div className="min-w-0 text-body-md text-on-surface">{pitchCopy}</div>
              </div>
              <div className="mt-lg flex flex-wrap gap-sm">{pitchAction}</div>
            </Card>
          )}

          {(interviews.length > 0 || unreadThreads.length > 0) && (
            <Section title="Interviews and messages">
              <RowList>
                {interviews.map((iv) => (
                  <li key={iv.id} className="flex flex-wrap items-center gap-md px-lg py-md">
                    <CalendarCheck
                      size={20}
                      strokeWidth={1.8}
                      className="shrink-0 text-text-secondary"
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-on-surface">
                        {iv.status === 'PROPOSED' ? 'Pick an interview time' : 'Interview booked'} ·{' '}
                        {iv.match.company.displayName}
                      </p>
                      <p className="text-body-sm text-text-secondary">
                        {iv.match.role.title}
                        {iv.chosenSlot ? ` · ${formatDateTime(iv.chosenSlot, zone)}` : ''}
                      </p>
                    </div>
                    <LinkButton
                      href={`/c/matches/${iv.matchId}`}
                      size="sm"
                      variant={iv.status === 'PROPOSED' ? 'primary' : 'secondary'}
                    >
                      {iv.status === 'PROPOSED' ? 'Choose a slot' : 'Open'}
                    </LinkButton>
                  </li>
                ))}
                {unreadThreads.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center gap-md px-lg py-md">
                    <MessageSquare
                      size={20}
                      strokeWidth={1.8}
                      className="shrink-0 text-text-secondary"
                      aria-hidden
                    />
                    <p className="min-w-0 flex-1 text-body-md text-on-surface">
                      New message from {m.company.displayName} about {m.role.title}
                    </p>
                    <LinkButton href={`/c/matches/${m.id}`} size="sm" variant="secondary">
                      Reply
                    </LinkButton>
                  </li>
                ))}
              </RowList>
            </Section>
          )}

          <Section
            title="Roles for you"
            actions={
              profile.visibility === 'PUBLISHED' && (
                <LinkButton href="/c/roles/interested" variant="ghost" size="sm">
                  Interested roles
                </LinkButton>
              )
            }
          >
            <Card className="flex flex-wrap items-center justify-between gap-md">
              {profile.visibility === 'PUBLISHED' ? (
                <>
                  <p className="text-body-md text-on-surface">
                    <span className="tabular font-semibold">{deck.length}</span>{' '}
                    {deck.length === 1 ? 'role fits' : 'roles fit'} your profile today. Interest is free;
                    sharing your details is a separate choice.
                  </p>
                  <LinkButton href="/c/roles" variant="secondary">
                    Open roles for you
                  </LinkButton>
                </>
              ) : (
                <p className="text-body-md text-on-surface">
                  Roles appear here once your pitch is published.
                </p>
              )}
            </Card>
          </Section>
        </div>

        <aside className="flex min-w-0 flex-col gap-5" aria-label="Your profile">
          <Card>
            <div className="flex items-center justify-between gap-sm">
              <h2 className="font-heading text-title-lg text-primary">Your profile</h2>
              <StatusChip tone={visibility[1]}>{visibility[0]}</StatusChip>
            </div>
            <dl className="mt-md divide-y divide-outline text-body-sm">
              <div className="flex items-center justify-between gap-md py-sm">
                <dt className="text-text-secondary">60s pitch</dt>
                <dd className="font-semibold text-on-surface">{pitchLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-md py-sm">
                <dt className="text-text-secondary">In company decks</dt>
                <dd className="font-semibold text-on-surface">
                  {live && profile.visibility === 'PUBLISHED' ? 'Yes' : 'No'}
                </dd>
              </div>
            </dl>
            <div className="mt-md">
              <div className="flex items-baseline justify-between text-body-sm">
                <span className="text-text-secondary">Profile strength</span>
                <span className="tabular font-semibold text-on-surface">{score}%</span>
              </div>
              <div className="mt-sm">
                <Meter value={score} label="Profile strength" />
              </div>
              {next && <p className="mt-sm text-body-sm text-text-secondary">{next}</p>}
            </div>
            <div className="mt-lg flex flex-col gap-sm">
              <LinkButton href="/c/profile" variant="secondary" full>
                Edit profile
              </LinkButton>
              {latest && (
                <LinkButton href="/c/profile/preview" variant="ghost" full>
                  See what companies see
                </LinkButton>
              )}
            </div>
          </Card>

          <Card>
            <h2 className="font-heading text-title-lg text-primary">Skill assessments</h2>
            {unverifiedExams.length ? (
              <ul className="mt-sm divide-y divide-outline">
                {unverifiedExams.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-md py-sm">
                    <span className="text-body-md text-on-surface">{e.skill.name} exam</span>
                    <span className="tabular text-body-sm text-text-secondary">20 min</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-sm text-body-sm text-on-surface">
                Take the AI interview for your title. Companies read the score card in 30 seconds.
              </p>
            )}
            <div className="mt-md">
              <LinkButton href="/c/assessments" variant="secondary" full>
                See exams and the AI interview
              </LinkButton>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  )
}

const VIS: Record<string, [string, 'success' | 'info' | 'neutral' | 'warning']> = {
  PUBLISHED: ['Published', 'success'],
  IN_REVIEW: ['In review', 'info'],
  DRAFT: ['Draft', 'neutral'],
  PAUSED: ['Paused', 'warning'],
}

function PitchChip({ status }: { status: string }) {
  const map: Record<string, [string, 'neutral' | 'info' | 'warning' | 'success' | 'danger']> = {
    DRAFT: ['Draft', 'neutral'],
    SUBMITTED: ['In review', 'info'],
    CHANGES_REQUESTED: ['Retake requested', 'warning'],
    APPROVED: ['Approved', 'success'],
    REJECTED: ['Not approved', 'danger'],
    PUBLISHED: ['Published', 'success'],
    ARCHIVED: ['Published', 'success'],
  }
  const [label, tone] = map[status] ?? ['Draft', 'neutral']
  return <StatusChip tone={tone}>{label}</StatusChip>
}
