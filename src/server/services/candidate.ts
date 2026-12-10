import { db } from '../db'
import { computeStrength, nextBestAction, type StrengthInput } from '@/lib/strength'

export async function strengthInput(candidateId: string): Promise<StrengthInput> {
  const p = await db.candidateProfile.findUniqueOrThrow({
    where: { id: candidateId },
    include: {
      skills: true,
      experiences: true,
      certificates: true,
      pitches: { where: { status: { in: ['APPROVED', 'PUBLISHED'] } }, take: 1 },
    },
  })
  return {
    pitchApproved: p.pitches.length > 0,
    headline: p.headline,
    whatIBring: p.whatIBring,
    projectProud: p.projectProud,
    myJourney: p.myJourney,
    jobCount: p.experiences.filter((e) => e.kind === 'JOB').length,
    skillCount: p.skills.length,
    anyVerifiedSkill: p.skills.some((s) => s.verifiedBy !== 'NONE'),
    certificateCount: p.certificates.length,
    hasPhoneOrLinkedIn: !!(p.phone || p.linkedinUrl),
  }
}

export async function refreshStrength(candidateId: string) {
  const input = await strengthInput(candidateId)
  const score = computeStrength(input)
  await db.candidateProfile.update({ where: { id: candidateId }, data: { profileStrength: score } })
  return { score, next: nextBestAction(input) }
}
