import type { Prisma } from '@prisma/client'
import { db, json } from '../db'
import { storage } from '../adapters/storage'
import { RUBRIC_LABEL, type InterviewRubric, type RubricKey } from '../adapters/ai'
import { formatDate } from '@/lib/dates'
import { formatExpectedPay } from '@/lib/money'
import type { Currency, PayPeriod } from '@/lib/types'
import type { CandidateView, PitchView, ScoreView } from '@/lib/views'

export const CANDIDATE_INCLUDE = {
  user: true,
  skills: { include: { skill: true }, orderBy: { level: 'desc' } },
  experiences: { orderBy: { startDate: 'desc' } },
  certificates: true,
  pitches: { where: { status: 'PUBLISHED' }, take: 1 },
  assessments: { include: { skill: true }, orderBy: { scoredAt: 'desc' } },
} satisfies Prisma.CandidateProfileInclude

export type CandidateFull = Prisma.CandidateProfileGetPayload<{ include: typeof CANDIDATE_INCLUDE }>

export async function loadCandidate(candidateId: string) {
  return db.candidateProfile.findUnique({ where: { id: candidateId }, include: CANDIDATE_INCLUDE })
}

export function pitchView(
  p: {
    id: string
    videoKey: string | null
    posterKey: string | null
    captionsVtt: string
    durationSec: number
    hasAudio: boolean
    transcript: string
    prompts: unknown
  },
  opts: { public?: boolean } = {},
): PitchView {
  return {
    id: p.id,
    videoUrl: p.videoKey ? storage.getSignedUrl(p.videoKey, 600, opts) : null,
    posterUrl: p.posterKey ? storage.getSignedUrl(p.posterKey, 600, opts) : null,
    captionsVtt: p.captionsVtt,
    durationSec: p.durationSec,
    hasAudio: p.hasAudio,
    sample: !!p.videoKey?.startsWith('fixtures/'),
    transcript: p.transcript,
    prompts: json(p.prompts, []),
  }
}

export function scoreView(a: CandidateFull['assessments'][number]): ScoreView {
  const r = json<InterviewRubric | null>(a.rubric, null)
  return {
    id: a.id,
    type: a.type as 'EXAM' | 'INTERVIEW',
    label:
      a.type === 'EXAM'
        ? `${a.skill?.name ?? 'Skill'} exam`
        : `AI interview: ${a.targetRoleTitle ?? ''}`.trim(),
    score: a.score ?? 0,
    verdict: a.verdict ?? 'MIXED',
    takenAt: (a.scoredAt ?? a.submittedAt ?? a.createdAt).toISOString(),
    reviewed: !!a.reviewedById,
    answeredInText: a.answeredInText,
    rubric: r
      ? (Object.keys(RUBRIC_LABEL) as RubricKey[])
          .filter((k) => r[k])
          .map((k) => ({ key: k, label: RUBRIC_LABEL[k], score: r[k].score, evidence: r[k].evidence }))
      : null,
  }
}

export function visibleScores(c: CandidateFull, at: Date) {
  return c.assessments.filter(
    (a) => a.published && a.status === 'SCORED' && a.score !== null && (!a.expiresAt || a.expiresAt > at),
  )
}

export function toCandidateView(
  c: CandidateFull,
  opts: { revealed: boolean; at: Date; self?: boolean; publicMedia?: boolean },
): CandidateView {
  const scores = (opts.self ? c.assessments.filter((a) => a.score !== null) : visibleScores(c, opts.at)).map(
    scoreView,
  )
  const p0 = c.pitches[0] ? pitchView(c.pitches[0], { public: opts.publicMedia }) : null
  // Text-first review: other people get the transcript, never the video or its still frame.
  const pitch = p0 && c.hideMedia && !opts.self ? { ...p0, videoUrl: null, posterUrl: null } : p0
  const view: CandidateView = {
    candidateId: c.id,
    displayName: opts.revealed ? `${c.firstName} ${c.lastName}` : `${c.firstName} ${c.lastName.slice(0, 1)}.`,
    firstName: c.firstName,
    initial: c.firstName.slice(0, 1).toUpperCase(),
    title: c.currentTitle,
    headline: c.headline,
    city: c.city,
    country: c.country,
    years: c.yearsExperience,
    noticeDays: c.noticePeriodDays,
    workModes: json<string[]>(c.workModes, []),
    pullQuote: c.pitches[0]?.pullQuote ?? '',
    pitch,
    skills: c.skills.map((s) => ({
      name: s.skill.name,
      level: s.level,
      verifiedBy: s.verifiedBy,
      source:
        s.verifiedBy === 'EXAM' && s.examScore && s.verifiedAt
          ? `Exam ${s.examScore} · ${formatDate(s.verifiedAt)}`
          : s.verifiedBy === 'DESK'
            ? 'Checked by MIYO desk'
            : s.verifiedBy === 'CERT'
              ? 'Certificate checked by MIYO desk'
              : undefined,
    })),
    scores,
    whatIBring: c.whatIBring,
    projectProud: c.projectProud,
    myJourney: c.myJourney,
    employerDisplay: c.employerDisplay,
    experiences: c.experiences.map((e) => ({
      kind: e.kind,
      orgDescriptor: e.orgDescriptor,
      title: e.title,
      start: e.startDate.toISOString(),
      end: e.endDate ? e.endDate.toISOString() : null,
      summary: e.summary,
    })),
    certificates: c.certificates
      .filter((x) => x.status !== 'REJECTED')
      .map((x) => ({ name: x.name, issuer: x.issuer })),
    payDisplay:
      opts.revealed || opts.self
        ? formatExpectedPay(
            c.expectedPayMinor,
            c.expectedPayCurrency as Currency,
            c.expectedPayPeriod as PayPeriod,
          )
        : null,
    revealed: opts.revealed,
  }
  if (opts.revealed) {
    view.contact = {
      fullName: `${c.firstName} ${c.lastName}`,
      lastName: c.lastName,
      email: c.user.email,
      phone: c.phone,
      linkedinUrl: c.linkedinUrl,
      portfolioUrl: c.portfolioUrl,
      resumeUrl: c.resumeKey ? `/api/candidate/${c.id}/resume` : null,
      employers: c.experiences.filter((e) => e.kind === 'JOB').map((e) => ({ org: e.org, title: e.title })),
    }
  }
  return view
}

export function assertBlind(
  v: CandidateView,
  c: {
    lastName: string
    user: { email: string }
    phone: string | null
    linkedinUrl: string | null
    resumeKey: string | null
    experiences: { org: string }[]
  },
) {
  const s = JSON.stringify(v)
  const leaks = [
    c.user.email,
    c.phone,
    c.linkedinUrl,
    c.resumeKey,
    ...c.experiences.map((e) => e.org),
  ].filter((x): x is string => !!x && s.includes(x))
  if (s.includes(`"lastName"`) || leaks.length) throw new Error('Blind view leaked private fields')
  return v
}

type Shared = { acceptedAt: Date | null; closedReason: string | null; status: string }
/**
 * Name, contact and résumé open when the candidate accepts. They close again if the candidate withdraws, or if
 * the company never wrote back.
 */
export function identityShared(m: Shared) {
  return !!m.acceptedAt && m.status !== 'EXPIRED' && m.closedReason !== 'CANDIDATE_WITHDREW'
}

export function matchName(m: Shared & { candidate: { firstName: string; lastName: string } }) {
  const { firstName, lastName } = m.candidate
  return `${firstName} ${identityShared(m) ? lastName : `${lastName.slice(0, 1)}.`}`
}
