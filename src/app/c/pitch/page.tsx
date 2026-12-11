import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { pitchLock } from '@/server/services/pitch'
import { Banner } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { PITCH_PROMPTS } from '@/lib/transcript'
import { PitchStudio } from './PitchStudio'

export const metadata = { title: 'Your pitch' }

export default async function PitchPage() {
  const u = await pageUser('CANDIDATE')
  const profile = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!profile || u.onboardingStep !== 'DONE') {
    return (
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
    )
  }
  const lock = await pitchLock(profile.id)
  return (
    <div className="space-y-4">
      <div>
        <p className="text-label-sm tracking-wider uppercase text-text-secondary">60-second pitch</p>
        <h1 className="font-headline text-headline-lg-mobile text-primary">Record your pitch</h1>
        <p className="mt-2 text-body-md text-on-surface">
          Three prompts, 20 seconds each. You can retake any prompt before you move on.
        </p>
      </div>
      {lock.locked ? (
        <Banner tone="info">{lock.reason}</Banner>
      ) : (
        <PitchStudio prompts={PITCH_PROMPTS.map((p) => ({ ...p, maxSec: 20 }))} />
      )}
    </div>
  )
}
