import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { loadCandidate, toCandidateView } from '@/server/serializers/candidate'
import { formatDate } from '@/lib/dates'
import { PreviewToggle } from './PreviewToggle'
import { track } from '@/server/events'

export const metadata = { title: 'Preview as a company' }

export default async function ProfilePreview({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const u = await pageUser('CANDIDATE')
  const p = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!p) redirect('/onboarding')
  const full = (await loadCandidate(p.id))!
  if (!full.pitches.length) {
    const draft = await db.pitch.findFirst({
      where: {
        candidateId: p.id,
        status: { in: ['APPROVED', 'SUBMITTED', 'DRAFT'] },
        videoKey: { not: null },
      },
      orderBy: { version: 'desc' },
    })
    if (draft) full.pitches = [draft]
  }
  const t = await now()
  const mode = (await searchParams).mode === 'after' ? 'after' : 'before'
  const lastMatch = await db.match.findFirst({
    where: { candidateId: p.id },
    include: { company: true },
    orderBy: { requestedAt: 'desc' },
  })
  const company = lastMatch?.company.displayName ?? 'a company'
  await track('profile_previewed', { mode }, { userId: u.id, role: 'CANDIDATE' })
  return (
    <PreviewToggle
      mode={mode}
      company={company}
      textFirst={p.hideMedia}
      hasResume={!!p.resumeKey}
      before={toCandidateView(full, { revealed: false, at: t })}
      after={toCandidateView(full, { revealed: true, at: t })}
      watermark={`Viewed by ${company === 'a company' ? 'Company name' : company} · ${formatDate(t)}`}
    />
  )
}
