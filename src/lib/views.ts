import type { PayBand } from './types'

export type PitchView = {
  id: string
  videoUrl: string | null
  posterUrl: string | null
  captionsVtt: string
  durationSec: number
  /** false when the reel is silent, so the player says so instead of offering a mute button. */
  hasAudio: boolean
  /** Fictional reel from the sample data. */
  sample: boolean
  transcript: string
  prompts: { key: string; label: string; startSec: number; endSec: number }[]
}

export type ScoreView = {
  id: string
  type: 'EXAM' | 'INTERVIEW'
  label: string
  score: number
  verdict: string
  takenAt: string
  reviewed: boolean
  answeredInText?: boolean
  rubric?: { key: string; label: string; score: number; evidence: string }[] | null
}

export type CandidateView = {
  candidateId: string
  displayName: string
  firstName: string
  initial: string
  title: string
  headline: string
  city: string
  country: string
  years: number
  noticeDays: number
  workModes: string[]
  pullQuote: string
  pitch: PitchView | null
  skills: { name: string; level: number; verifiedBy: string; source?: string }[]
  scores: ScoreView[]
  whatIBring: string | null
  projectProud: string | null
  myJourney: string | null
  employerDisplay: string | null
  experiences: {
    kind: string
    orgDescriptor: string
    title: string
    start: string
    end: string | null
    summary: string
  }[]
  certificates: { name: string; issuer: string }[]
  payDisplay: string | null
  revealed: boolean
  contact?: {
    fullName: string
    lastName: string
    email: string
    phone: string | null
    linkedinUrl: string | null
    portfolioUrl?: string | null
    resumeUrl: string | null
    employers: { org: string; title: string }[]
  }
}

export type FitView = { total: number; why: string[]; band: PayBand }

export type DeckCard = CandidateView & { fit: FitView; interested: boolean; sharesNow: boolean }

export type RoleCardView = {
  roleId: string
  ref: string
  title: string
  company: {
    id: string
    name: string
    monogram: string
    tier: string
    tierTooltip: string
    reliability: number | null
  }
  city: string
  country: string
  workMode: string
  payRange: string
  paidInNote: string | null
  skills: { name: string; required: boolean; minLevel: number; mine: boolean }[]
  noticeMaxDays: number
  summary: string
  employmentType: string
  responsibilities: string[]
  mustHaves: string[]
  niceToHaves: string[]
  fit?: FitView
}
