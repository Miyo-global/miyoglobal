import Image from 'next/image'
import Link from 'next/link'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { expireDueRecords, buildRoleDeck } from '@/server/services/matching'
import { strengthInput } from '@/server/services/candidate'
import { pitchLock } from '@/server/services/pitch'
import { nextBestAction, computeStrength } from '@/lib/strength'
import { formatDateTime, zoneFor } from '@/lib/dates'
import { Card, Banner, Meter, CompanyMark } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { StatusChip, Overline, TrustBadge } from '@/components/ui/Chips'
import { TimerChip } from '@/components/ui/TimerChip'
import { ActionButton } from '@/components/candidate/PublishButton'
import { storage } from '@/server/adapters/storage'

export const metadata = { title: 'Home' }

export default async function CandidateHome() {
  const u = await pageUser('CANDIDATE')
  const profile = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!profile || u.onboardingStep !== 'DONE') {
    return (
      <div className="space-y-4">
        <h1 className="font-headline text-headline-lg-mobile text-primary">
          Hello {u.fullName.split(' ')[0]}
        </h1>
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
  const [requests, unreadThreads, pitches, lock, sInput, exams, deck, asks] = await Promise.all([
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
  const tile = 'flex flex-col gap-xs rounded-md border border-outline bg-surface-card p-lg'
  return (
    <div className="flex flex-col gap-lg">
      <h1 className="sr-only">Home</h1>

      {requests.map((m) => (
        <section key={m.id} className="rounded-md border-2 border-brand-gold bg-surface-card p-lg">
          <div className="flex items-center justify-between gap-sm">
            <span className="rounded-sm bg-gold-container px-sm py-[2px] text-label-sm font-semibold text-on-gold-container">
              Action needed · Match request
            </span>
            <TimerChip deadline={m.respondBy.toISOString()} serverNow={t.toISOString()} suffix=" left" />
          </div>
          <div className="mt-md flex items-start gap-md">
            <CompanyMark text={m.company.logoMonogram} size={36} />
            <div className="min-w-0 flex-1">
              <h2 className="font-title text-title-lg font-semibold text-primary">
                {m.company.displayName} wants to match
              </h2>
              <p className="text-body-sm text-text-secondary">{m.role.title}</p>
              <div className="mt-xs">
                <TrustBadge tier={m.company.trustTier} />
              </div>
            </div>
          </div>
          <p className="mt-md rounded bg-surface p-md text-body-sm text-on-surface">
            Accept by {formatDateTime(m.respondBy, zone)} to share your name and contact.
          </p>
          <div className="mt-md">
            <LinkButton href={`/c/matches/${m.id}`} variant="primary" full>
              Review &amp; accept
            </LinkButton>
          </div>
        </section>
      ))}

      {asks.map((a) => (
        <section key={a.id} className="rounded-md border border-outline bg-surface-card p-lg">
          <h2 className="font-title text-title-lg text-primary">
            Can we show you to {a.request.company.displayName}?
          </h2>
          <p className="mt-xs text-body-sm text-text-secondary">{a.request.role.title}</p>
          <div className="mt-md">
            <LinkButton href="/c/select" full>
              See what would be shared
            </LinkButton>
          </div>
        </section>
      ))}

      {unreadThreads.length > 0 && (
        <Card className="p-lg sm:p-lg">
          <Overline>New messages</Overline>
          <ul className="mt-sm flex flex-col gap-sm">
            {unreadThreads.map((m) => (
              <li key={m.id}>
                <Link href={`/c/matches/${m.id}`} className="text-body-md text-primary underline">
                  New message from {m.company.displayName} about {m.role.title}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-md">
        <Link href={latest ? '/c/pitch/preview' : '/c/pitch'} className={tile}>
          <span className="text-label-md text-text-secondary">60s pitch</span>
          <span className="font-title text-title-lg font-semibold text-primary">{pitchLabel}</span>
          <span className="text-label-sm text-success">
            {live ? 'Live in company decks' : 'Companies see it first'}
          </span>
        </Link>
        <Link href="/c/profile" className={tile}>
          <span className="text-label-md text-text-secondary">Profile strength</span>
          <span className="font-mono text-mono-lg text-primary">{score}%</span>
          <span className="text-label-sm text-success">{next ? 'Next step below' : 'Complete'}</span>
        </Link>
      </div>
      <div className="sr-only">
        <Meter value={score} label="Profile strength" />
      </div>
      {next && (
        <p className="-mt-sm text-body-sm text-text-secondary">
          {next}{' '}
          <Link href="/c/profile" className="text-primary underline">
            Edit profile
          </Link>
        </p>
      )}

      {!latest ? (
        <Card className="p-lg sm:p-lg" data-testid="get-started">
          <h2 className="font-title text-title-lg font-semibold text-primary">Get into company decks</h2>
          <p className="mt-2 text-body-md text-on-surface">
            Companies can&apos;t see you until your pitch is published. It takes about five minutes.
          </p>
          <ol className="mt-md flex flex-col gap-sm">
            {[
              ['Record your pitch', 'Three guided prompts, 20 seconds each. Retake any prompt.'],
              ['MIYO desk review', 'Within one working day, usually by 18:00 IST.'],
              ['Publish', 'You choose when your approved pitch goes live.'],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-md">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-mono-sm ${i === 0 ? 'bg-brand-gold text-on-brand-gold' : 'bg-surface-container text-text-secondary'}`}
                  aria-hidden
                >
                  {i + 1}
                </span>
                <span className="text-body-sm">
                  <span className="block font-semibold text-on-surface">{t}</span>
                  <span className="text-text-secondary">{d}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-col gap-sm sm:flex-row">
            <LinkButton href="/c/pitch" variant="accent" size="lg" full>
              Record my pitch
            </LinkButton>
            <LinkButton href="/c/assessments" variant="secondary" size="lg" full>
              Take a skill exam first
            </LinkButton>
          </div>
        </Card>
      ) : latest.status === 'PUBLISHED' || latest.status === 'ARCHIVED' ? null : (
        <Card className="p-lg sm:p-lg">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-title text-title-lg font-semibold text-primary">Your pitch</h2>
            <PitchChip status={latest.status} />
          </div>
          <div className="mt-3 flex gap-4">
            {latest.posterKey && (
              <Image
                unoptimized
                width={64}
                height={112}
                src={storage.getSignedUrl(latest.posterKey)}
                alt=""
                className="h-28 w-16 shrink-0 rounded bg-deep-navy object-cover"
              />
            )}
            <div className="min-w-0 text-body-md text-on-surface">
              {latest.status === 'DRAFT' && (
                <p>Your recording is saved. Preview it and submit it for review.</p>
              )}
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
              {latest.status === 'PUBLISHED' && (
                <p>
                  Live in company decks.{' '}
                  {profile.visibility === 'PAUSED'
                    ? 'Your profile is paused, so companies cannot see it right now.'
                    : ''}
                </p>
              )}
              {latest.status === 'ARCHIVED' && live && <p>Live in company decks.</p>}
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            {latest.status === 'DRAFT' && (
              <LinkButton href="/c/pitch/preview" variant="accent" full>
                Preview and submit
              </LinkButton>
            )}
            {latest.status === 'CHANGES_REQUESTED' && (
              <LinkButton href="/c/pitch" variant="accent" full>
                Record again
              </LinkButton>
            )}
            {latest.status === 'APPROVED' && (
              <ActionButton
                url={`/api/pitch/${latest.id}/publish`}
                label="Publish my pitch"
                full
                done="Your pitch is live in company decks."
              />
            )}
            {latest.status === 'PUBLISHED' && (
              <LinkButton href="/c/profile/preview" variant="secondary" full>
                See what companies see
              </LinkButton>
            )}
          </div>
        </Card>
      )}

      <div className="grid gap-lg lg:grid-cols-2 lg:items-start">
        <Card className="p-lg sm:p-lg">
          <div className="flex items-baseline justify-between">
            <h2 className="font-title text-title-lg font-semibold text-primary">Skill assessments</h2>
            <Link href="/c/assessments" className="text-label-md text-primary underline">
              View all
            </Link>
          </div>
          {unverifiedExams.length ? (
            <ul className="mt-md flex flex-col divide-y divide-outline">
              {unverifiedExams.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-md py-sm">
                  <span className="text-label-lg text-on-surface">{e.skill.name} exam</span>
                  <span className="font-mono text-mono-sm text-text-secondary">20 min</span>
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

        <section className="flex flex-col gap-md">
          <div className="flex items-baseline justify-between">
            <h2 className="font-title text-title-lg font-semibold text-primary">Roles for you</h2>
            {profile.visibility === 'PUBLISHED' && (
              <Link href="/c/roles" className="text-label-md text-primary underline">
                Open deck ({deck.length})
              </Link>
            )}
          </div>
          {profile.visibility === 'PUBLISHED' ? (
            <Card className="p-lg sm:p-lg">
              <p className="text-body-md text-on-surface">
                <span className="font-mono">{deck.length}</span>{' '}
                {deck.length === 1 ? 'role fits' : 'roles fit'} your profile today.
              </p>
              <div className="mt-md">
                <LinkButton href="/c/roles" variant="secondary" full>
                  Open roles for you
                </LinkButton>
              </div>
            </Card>
          ) : (
            <p className="text-body-sm text-on-surface">Roles appear here once your pitch is published.</p>
          )}
        </section>
      </div>
    </div>
  )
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
