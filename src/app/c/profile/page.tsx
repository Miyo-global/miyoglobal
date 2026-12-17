import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { now } from '@/server/clock'
import { strengthInput } from '@/server/services/candidate'
import { computeStrength, nextBestAction } from '@/lib/strength'
import { minorToInput } from '@/lib/money'
import { storage } from '@/server/adapters/storage'
import type { Currency, PayPeriod } from '@/lib/types'
import { ProfileEditor } from './ProfileEditor'

export const metadata = { title: 'Profile' }

export default async function ProfilePage() {
  const u = await pageUser('CANDIDATE')
  const p = await db.candidateProfile.findUnique({
    where: { userId: u.id },
    include: {
      skills: { include: { skill: true }, orderBy: { level: 'desc' } },
      experiences: { orderBy: { startDate: 'desc' } },
      certificates: true,
      pitches: { orderBy: { version: 'desc' }, take: 1 },
      assessments: {
        include: { skill: true },
        where: { score: { not: null } },
        orderBy: { scoredAt: 'desc' },
      },
    },
  })
  if (!p) redirect('/onboarding')
  const t = await now()
  const si = await strengthInput(p.id)
  const catalog = await db.skill.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true, hasExam: true },
  })
  return (
    <ProfileEditor
      catalog={catalog}
      strength={{ score: computeStrength(si), next: nextBestAction(si) }}
      data={{
        name: `${p.firstName} ${p.lastName}`,
        visibility: p.visibility,
        basics: {
          currentTitle: p.currentTitle,
          city: p.city,
          noticePeriodDays: p.noticePeriodDays,
          payAmount: minorToInput(
            p.expectedPayMinor,
            p.expectedPayCurrency as Currency,
            p.expectedPayPeriod as PayPeriod,
          ),
          payCurrency: p.expectedPayCurrency,
          workModes: json<string[]>(p.workModes, []),
        },
        headline: p.headline,
        whatIBring: p.whatIBring ?? '',
        projectProud: p.projectProud ?? '',
        myJourney: p.myJourney ?? '',
        phone: p.phone ?? '',
        linkedinUrl: p.linkedinUrl ?? '',
        portfolioUrl: p.portfolioUrl ?? '',
        hideMedia: p.hideMedia,
        hasResume: !!p.resumeKey,
        hasPhoto: !!p.photoKey,
        years: p.yearsExperience,
        photoUrl: p.photoKey
          ? storage.getSignedUrl(p.photoKey)
          : p.pitches[0]?.posterKey
            ? storage.getSignedUrl(p.pitches[0].posterKey)
            : null,
        pitch: p.pitches[0]
          ? {
              status: p.pitches[0].status,
              durationSec: p.pitches[0].durationSec,
              pullQuote: p.pitches[0].pullQuote,
              posterUrl: p.pitches[0].posterKey ? storage.getSignedUrl(p.pitches[0].posterKey) : null,
            }
          : null,
        experiences: p.experiences.map((e) => ({
          id: e.id,
          kind: e.kind,
          org: e.org,
          orgDescriptor: e.orgDescriptor,
          title: e.title,
          startDate: e.startDate.toISOString().slice(0, 7),
          endDate: e.endDate ? e.endDate.toISOString().slice(0, 7) : '',
          summary: e.summary,
        })),
        skills: p.skills.map((s) => ({
          skillId: s.skillId,
          name: s.skill.name,
          hasExam: s.skill.hasExam,
          level: s.level,
          years: s.years,
          verifiedBy: s.verifiedBy,
          examScore: s.examScore,
        })),
        certificates: p.certificates.map((c) => ({
          id: c.id,
          name: c.name,
          issuer: c.issuer,
          issuedOn: c.issuedOn.toISOString().slice(0, 10),
          status: c.status,
        })),
        assessments: p.assessments.map((a) => ({
          id: a.id,
          label: a.type === 'EXAM' ? `${a.skill?.name} exam` : `AI interview: ${a.targetRoleTitle}`,
          score: a.score!,
          status: a.status,
          published: a.published,
          expired: !!a.expiresAt && a.expiresAt <= t,
        })),
      }}
    />
  )
}
