import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { autoChecks } from '@/server/services/pitch'
import { pitchView } from '@/server/serializers/candidate'
import { ai } from '@/server/adapters/ai'
import { PreviewClient } from './PreviewClient'

export const metadata = { title: 'Preview your pitch' }

export default async function PitchPreview() {
  const u = await pageUser('CANDIDATE')
  const profile = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!profile) redirect('/onboarding')
  const pitch = await db.pitch.findFirst({
    where: { candidateId: profile.id, status: 'DRAFT', videoKey: { not: null } },
    orderBy: { version: 'desc' },
  })
  if (!pitch) redirect('/c/pitch')
  const quotes = await ai.summarisePitch(pitch.transcript)
  return (
    <PreviewClient
      pitch={{ ...pitchView(pitch), status: pitch.status, pullQuote: pitch.pullQuote }}
      checks={autoChecks(pitch)}
      quotes={quotes}
      watermark={`Preview · ${profile.firstName} ${profile.lastName.slice(0, 1)}.`}
    />
  )
}
