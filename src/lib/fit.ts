import { payBand } from './payband'
import type { Currency, PayBand, PayPeriod, VerifiedBy } from './types'

export type FitCandidate = {
  city: string
  country: string
  openToCountries: string[]
  workModes: string[]
  noticePeriodDays: number
  expectedPayMinor: number
  expectedPayCurrency: Currency
  expectedPayPeriod: PayPeriod
  skills: { skillId: string; name: string; level: number; verifiedBy: VerifiedBy | string }[]
  /** Published, unexpired, SCORED assessments only. */
  scores: { type: 'EXAM' | 'INTERVIEW' | string; skillId?: string | null; score: number }[]
}

export type FitRole = {
  city: string
  country: string
  workMode: string
  noticeMaxDays: number
  payMaxMinor: number
  payCurrency: Currency
  payPeriod: PayPeriod
  skills: { skillId: string; name: string; required: boolean; minLevel: number }[]
}

export type FitResult = {
  total: number
  why: string[]
  band: PayBand
  parts: { skills: number; assess: number; pay: number; loc: number; notice: number }
}

const COUNTRY_NAME: Record<string, string> = { IN: 'India', AE: 'UAE' }

/** PRD_06 §7.1. */
export function fitScore(c: FitCandidate, r: FitRole, inrPerAed?: number): FitResult {
  const req = r.skills.filter((s) => s.required)
  const nice = r.skills.filter((s) => !s.required)
  const bySkill = new Map(c.skills.map((s) => [s.skillId, s]))

  let reqPts = 0
  let verifiedLabel: string | null = null
  for (const rs of req) {
    const cs = bySkill.get(rs.skillId)
    let s: number
    if (!cs) s = 0
    else if (cs.level >= rs.minLevel) s = 1
    else if (cs.level === rs.minLevel - 1) s = 0.5
    else s = 0.2
    if (cs && cs.verifiedBy === 'NONE') s *= 0.8
    if (cs && cs.verifiedBy !== 'NONE' && !verifiedLabel) verifiedLabel = `${rs.name} verified`
    reqPts += s
  }
  const niceHave = nice.filter((n) => bySkill.has(n.skillId)).length
  const skills = (req.length ? (40 * reqPts) / req.length : 0) + 5 * (niceHave / Math.max(1, nice.length))

  const roleSkillIds = new Set(r.skills.map((s) => s.skillId))
  const rel = c.scores.filter((s) => s.type === 'INTERVIEW' || (s.skillId && roleSkillIds.has(s.skillId)))
  const best = rel.length ? rel.reduce((a, b) => (b.score > a.score ? b : a)) : null
  const assess = best ? 0.2 * best.score : 8

  const band = payBand(
    { minor: c.expectedPayMinor, currency: c.expectedPayCurrency, period: c.expectedPayPeriod },
    r,
    inrPerAed,
  )
  const pay = { IN_BAND: 15, STRETCH: 7, OUT_OF_BAND: 0 }[band]

  let loc: number
  if (c.city.toLowerCase() === r.city.toLowerCase()) loc = 12
  else if (c.country === r.country && r.workMode !== 'ONSITE' && c.workModes.includes(r.workMode)) loc = 9
  else if (c.country === r.country) loc = 6
  else if (c.openToCountries.includes(r.country) || r.workMode === 'REMOTE') loc = 4
  else loc = 0

  let notice: number
  if (c.noticePeriodDays <= r.noticeMaxDays) notice = 8
  else if (c.noticePeriodDays <= r.noticeMaxDays + 30) notice = 3
  else notice = 0

  const total = Math.round(skills + assess + pay + loc + notice)

  const reasons: { label: string; pts: number }[] = []
  if (verifiedLabel) reasons.push({ label: verifiedLabel, pts: skills })
  if (band === 'IN_BAND') reasons.push({ label: 'In budget', pts: pay })
  if (band === 'STRETCH') reasons.push({ label: 'Slightly above budget', pts: pay })
  if (loc === 12) reasons.push({ label: c.city, pts: loc })
  if (loc === 4) reasons.push({ label: `Open to ${COUNTRY_NAME[r.country] ?? r.country}`, pts: loc })
  if (notice === 8)
    reasons.push({
      label: c.noticePeriodDays === 0 ? 'Can join now' : `Joins in ${c.noticePeriodDays} days`,
      pts: notice,
    })
  if (best && assess >= 16) {
    const label = best.type === 'INTERVIEW' ? `Interview ${best.score}` : `Exam ${best.score}`
    reasons.push({ label, pts: assess })
  }
  const why = reasons
    .map((x, i) => ({ ...x, i }))
    .sort((a, b) => b.pts - a.pts || a.i - b.i)
    .slice(0, 3)
    .map((x) => x.label)

  return { total, why, band, parts: { skills, assess, pay, loc, notice } }
}
