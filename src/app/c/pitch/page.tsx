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
    <div className="flex flex-col gap-lg">
      <div>
        <h1 className="sr-only">Record your pitch</h1>
        <p className="text-body-sm text-text-secondary">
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
