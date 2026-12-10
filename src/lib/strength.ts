// PRD_02 §7.1 profile strength and next best action.
export type StrengthInput = {
  pitchApproved: boolean
  headline?: string | null
  whatIBring?: string | null
  projectProud?: string | null
  myJourney?: string | null
  jobCount: number
  skillCount: number
  anyVerifiedSkill: boolean
  certificateCount: number
  hasPhoneOrLinkedIn: boolean
}

const STEPS: { pts: number; ok: (p: StrengthInput) => boolean; action: string }[] = [
  { pts: 30, ok: (p) => p.pitchApproved, action: 'Get your pitch approved' },
  { pts: 5, ok: (p) => !!p.headline, action: 'Add a headline' },
  { pts: 10, ok: (p) => !!p.whatIBring, action: 'Fill in What I bring' },
  { pts: 10, ok: (p) => !!p.projectProud, action: "Add a project you're proud of" },
  { pts: 5, ok: (p) => !!p.myJourney, action: 'Fill in My journey' },
  { pts: 10, ok: (p) => p.jobCount >= 1, action: 'Add a job to your experience' },
  { pts: 10, ok: (p) => p.skillCount >= 3, action: 'Add at least three skills' },
  { pts: 10, ok: (p) => p.anyVerifiedSkill, action: 'Verify a skill with an exam' },
  { pts: 5, ok: (p) => p.certificateCount >= 1, action: 'Add a certificate' },
  { pts: 5, ok: (p) => p.hasPhoneOrLinkedIn, action: 'Add your phone or LinkedIn' },
]

export function computeStrength(p: StrengthInput): number {
  return Math.min(
    100,
    STEPS.reduce((s, step) => s + (step.ok(p) ? step.pts : 0), 0),
  )
}

export function nextBestAction(p: StrengthInput): string | null {
  const score = computeStrength(p)
  const step = STEPS.find((s) => !s.ok(p))
  if (!step) return null
  return `${step.action} to reach ${Math.min(100, score + step.pts)}%.`
}
