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
  const [requests, unreadThreads, pitches, lock, sInput, exams, deck] = await Promise.all([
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
  ])
  const latest = pitches.find((p) => p.status !== 'DRAFT' || p.videoKey) ?? null
  const live = pitches.find((p) => p.status === 'PUBLISHED')
  const score = computeStrength(sInput)
  const next = nextBestAction(sInput)
  const unverifiedExams = exams.filter((e) => e.verifiedBy === 'NONE')
  const admin = latest?.reviewedById ? await db.user.findUnique({ where: { id: latest.reviewedById } }) : null
  const reviewer = admin?.fullName.split(' ')[0] ?? 'The MIYO desk'

  return (
    <div className="space-y-4">
      <h1 className="font-headline text-headline-lg-mobile text-primary">Hello {profile.firstName}</h1>

      {(requests.length > 0 || unreadThreads.length > 0) && (
        <Card className="border-brand-gold">
          <Overline>Action needed</Overline>
          <ul className="mt-3 space-y-3">
            {requests.map((m) => (
              <li key={m.id} className="flex items-start gap-3">
                <CompanyMark text={m.company.logoMonogram} size={36} />
                <div className="min-w-0 flex-1">
                  <Link href={`/c/matches/${m.id}`} className="font-semibold text-on-surface hover:underline">
                    {m.company.displayName} wants to talk about {m.role.title}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <TrustBadge tier={m.company.trustTier} />
                    <TimerChip
                      deadline={m.respondBy.toISOString()}
                      serverNow={t.toISOString()}
                      suffix=" to reply"
                    />
                  </div>
                  <p className="mt-1 text-body-sm text-text-secondary">
                    Accept by {formatDateTime(m.respondBy, zone)} to share your name and contact.
                  </p>
                </div>
              </li>
            ))}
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

      {!latest ? (
        <Card>
          <h2 className="font-headline text-headline-md text-primary">Your pitch</h2>
          <p className="mt-2 text-body-md text-on-surface">
            Record your 60-second pitch. Companies see it before your name.
          </p>
          <div className="mt-4">
            <LinkButton href="/c/pitch" variant="accent" size="lg" full>
              Record my pitch
            </LinkButton>
          </div>
        </Card>
      ) : (
        <Card>
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-headline text-headline-md text-primary">Your pitch</h2>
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

      <Card>
        <div className="flex items-baseline justify-between">
          <h2 className="font-headline text-headline-md text-primary">Profile strength</h2>
          <span className="font-mono text-title-md text-on-surface">{score}%</span>
        </div>
        <div className="mt-3">
          <Meter value={score} label="Profile strength" />
        </div>
        {next && (
          <p className="mt-3 text-body-sm text-on-surface">
            {next}{' '}
            <Link href="/c/profile" className="text-primary underline">
              Edit profile
            </Link>
          </p>
        )}
      </Card>

      <Card>
        <h2 className="font-headline text-headline-md text-primary">Prove a skill</h2>
        {unverifiedExams.length ? (
          <p className="mt-2 text-body-md text-on-surface">
            {unverifiedExams.map((e) => e.skill.name).join(', ')}{' '}
            {unverifiedExams.length === 1 ? 'has' : 'have'} a 20-minute exam. A score of 70 or more adds a
            verified badge to your card.
          </p>
        ) : (
          <p className="mt-2 text-body-md text-on-surface">
            Take the AI interview for your title. Companies read the score card in 30 seconds.
          </p>
        )}
        <div className="mt-4">
          <LinkButton href="/c/assessments" variant="secondary" full>
            See exams and the AI interview
          </LinkButton>
        </div>
      </Card>

      <Card>
        <h2 className="font-headline text-headline-md text-primary">Roles for you</h2>
        {profile.visibility === 'PUBLISHED' ? (
          <>
            <p className="mt-2 text-body-md text-on-surface">
              <span className="font-mono">{deck.length}</span> {deck.length === 1 ? 'role fits' : 'roles fit'}{' '}
              your profile today.
            </p>
            <div className="mt-4">
              <LinkButton href="/c/roles" variant="secondary" full>
                Open roles for you
              </LinkButton>
            </div>
          </>
        ) : (
          <p className="mt-2 text-body-md text-on-surface">Roles appear here once your pitch is published.</p>
        )}
      </Card>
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
