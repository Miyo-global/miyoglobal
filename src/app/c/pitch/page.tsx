import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { pitchLock } from '@/server/services/pitch'
import { Banner } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { PITCH_PROMPTS } from '@/lib/transcript'
import { PitchStudio } from './PitchStudio'
import { PageTop } from '@/components/candidate/PageTop'
import { ActionButton } from '@/components/candidate/PublishButton'

export const metadata = { title: 'Your pitch' }

export default async function PitchPage() {
  const u = await pageUser('CANDIDATE')
  const profile = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!profile || u.onboardingStep !== 'DONE') {
    return (
      <div className="flex flex-col gap-lg">
        <PageTop title="Record your pitch" />
        <Banner
          tone="info"
          action={
            <LinkButton href="/onboarding" size="sm">
              Finish profile
            </LinkButton>
          }
        >
          Finish your profile to record a pitch.
        </Banner>
      </div>
    )
  }
  const lock = await pitchLock(profile.id)
  const latest = await db.pitch.findFirst({
    where: { candidateId: profile.id, status: { not: 'DRAFT' } },
    orderBy: { version: 'desc' },
  })
  const reviewer = latest?.reviewedById
    ? ((await db.user.findUnique({ where: { id: latest.reviewedById } }))?.fullName.split(' ')[0] ??
      'The MIYO desk')
    : 'The MIYO desk'
  return (
    <div className="flex flex-col gap-lg">
      <PageTop title="Record your pitch">
        Three prompts, 20 seconds each. You can pause, and retake any prompt before you move on. Nothing is
        sent until you submit it for review.
      </PageTop>
      {latest?.status === 'APPROVED' && (
        <Banner
          tone="success"
          title="Approved and waiting for you"
          action={
            <ActionButton
              url={`/api/pitch/${latest.id}/publish`}
              label="Publish my pitch"
              done="Your pitch is live in company decks."
            />
          }
        >
          The MIYO desk approved your pitch. Companies only see it after you publish it. Recording a new one
          replaces it and needs another review.
        </Banner>
      )}
      {latest?.status === 'CHANGES_REQUESTED' && (
        <Banner tone="warning" title="Retake requested">
          {reviewer} from the MIYO desk asked for a retake
          {latest.reviewNote ? `: “${latest.reviewNote}”` : '.'}
        </Banner>
      )}
      {latest?.status === 'REJECTED' && (
        <Banner tone="danger" title="This pitch was not approved">
          {reviewer} from the MIYO desk could not approve it
          {latest.reviewNote ? `: “${latest.reviewNote}”` : '.'}{' '}
          {lock.reason ?? 'You can record a new one now.'}
        </Banner>
      )}
      {latest?.status === 'SUBMITTED' && (
        <Banner tone="info" title="In review">
          Sent to the MIYO desk. We review pitches within one working day, usually by 18:00 IST.
        </Banner>
      )}
      {lock.locked && latest?.status !== 'SUBMITTED' && latest?.status !== 'REJECTED' ? (
        <Banner tone="info">{lock.reason}</Banner>
      ) : lock.locked ? null : (
        <section className="rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]">
          <PitchStudio prompts={PITCH_PROMPTS.map((p) => ({ ...p, maxSec: 20 }))} />
        </section>
      )}
    </div>
  )
}
